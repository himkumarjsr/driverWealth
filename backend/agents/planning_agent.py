"""
LangChain tool-calling Financial Planning Agent.

Generates a structured 1-year financial plan (JSON) for a driver.
If no Anthropic API key is configured, falls back to deterministic plan generation.
"""

import json
import os
import re
from typing import Optional
from datetime import datetime, timedelta

from langchain.agents import AgentExecutor, create_tool_calling_agent
from langchain_anthropic import ChatAnthropic
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.tools import tool
from langchain_core.messages import SystemMessage, HumanMessage

from .nudge_agent import get_daily_nudge
from .scoring_agent import calculate_health_score
from .waterfall_agent import get_waterfall


def _extract_json_object(text: str) -> str:
    """
    Best-effort extraction of a single JSON object from LLM output.
    Handles cases where the model wraps JSON with extra text or code fences.
    """
    if not text:
        return ""
    s = text.strip()
    if s.startswith("```"):
        parts = s.split("```", 2)
        if len(parts) >= 2:
            s = parts[1]
            if s.lstrip().startswith("json"):
                s = s.lstrip()[4:]
            s = s.strip()
    start = s.find("{")
    end = s.rfind("}")
    if start == -1 or end == -1 or end <= start:
        return s
    return s[start : end + 1].strip()


def _merge_ai_plan_with_base(ai_plan: dict, base_plan: dict) -> dict:
    """
    Ensure the response matches the expected schema even if the LLM returns
    partial / differently-shaped JSON.
    """
    plan = dict(base_plan)

    def _is_year_plan_valid(v):
        if not isinstance(v, dict):
            return False
        for k in ("q1", "q2", "q3", "q4"):
            if k not in v or not isinstance(v[k], dict):
                return False
        return True

    def _is_daily_target_valid(v):
        return isinstance(v, dict) and isinstance(v.get("total_rides"), (int, float)) and isinstance(
            v.get("breakdown"), list
        )

    # Simple keys where type checking is trivial.
    for k in ("health_score", "score_label", "score_color", "score_breakdown"):
        if k in ai_plan:
            plan[k] = ai_plan[k]

    if isinstance(ai_plan.get("diagnosis"), dict):
        plan["diagnosis"] = ai_plan["diagnosis"]
    if isinstance(ai_plan.get("primary_goal"), dict):
        plan["primary_goal"] = ai_plan["primary_goal"]
    if _is_year_plan_valid(ai_plan.get("year_plan")):
        plan["year_plan"] = ai_plan["year_plan"]
    if _is_daily_target_valid(ai_plan.get("daily_target")):
        plan["daily_target"] = ai_plan["daily_target"]
    if isinstance(ai_plan.get("investment_advice"), dict):
        plan["investment_advice"] = ai_plan["investment_advice"]
    if isinstance(ai_plan.get("next_milestone_message"), str) and ai_plan["next_milestone_message"].strip():
        plan["next_milestone_message"] = ai_plan["next_milestone_message"]

    return plan


def _parse_retry_after_seconds(error_text: str) -> Optional[int]:
    """
    Parse retry duration like '21m50.68s' from Groq error text.
    Returns seconds (rounded up) or None.
    """
    if not error_text:
        return None
    m = re.search(r"try again in\s+(\d+)m(\d+(?:\.\d+)?)s", error_text, flags=re.IGNORECASE)
    if not m:
        return None
    mins = int(m.group(1))
    secs = float(m.group(2))
    return int(mins * 60 + secs + 0.999)


def _repair_to_json(llm, text: str) -> str:
    """
    Second-pass repair: ask the model to output strict JSON only.
    Returns raw string (should be a JSON object).
    """
    cleaned = (text or "").strip()
    # Force JSON-only mode when supported (Groq structured output).
    llm_json = llm
    try:
        llm_json = llm.bind(response_format={"type": "json_object"})
    except Exception:
        llm_json = llm

    msgs = [
        SystemMessage(
            content=(
                "You are a JSON repair tool. Convert the user's content into ONE valid JSON object.\n"
                "- Output ONLY JSON (no markdown, no explanations)\n"
                "- Use double quotes for all keys/strings\n"
                "- Use true/false/null (JSON)\n"
                "- Do not add trailing commas\n"
            )
        ),
        HumanMessage(content=cleaned),
    ]
    res = llm_json.invoke(msgs)
    return getattr(res, "content", "") or ""


@tool
def health_score_tool(driver_json: str) -> str:
    """Deterministic health score calculator. Input: driver JSON string."""
    driver = json.loads(driver_json)
    return json.dumps(calculate_health_score(driver))


@tool
def waterfall_tool(driver_json: str) -> str:
    """Deterministic waterfall generator. Input: driver JSON string."""
    driver = json.loads(driver_json)
    return json.dumps(get_waterfall(driver))


@tool
def nudge_tool(driver_json: str) -> str:
    """Deterministic nudge calculator. Input: driver JSON string."""
    driver = json.loads(driver_json)
    return json.dumps(get_daily_nudge(driver))


@tool
def goal_timeline_tool(params_json: str) -> str:
    """
    Estimate months to reach goal.
    Input JSON: {"current": float, "target": float, "monthly_contribution": float}
    """
    params = json.loads(params_json)
    current = float(params.get("current", 0))
    target = float(params.get("target", 0))
    monthly_contrib = float(params.get("monthly_contribution", 0))

    if monthly_contrib <= 0:
        return json.dumps({"months_needed": 999, "feasible": False})

    gap = max(target - current, 0)
    months = gap / monthly_contrib
    target_date = (datetime.now() + timedelta(days=months * 30)).strftime("%Y-%m")
    return json.dumps(
        {
            "months_needed": round(months, 1),
            "target_date": target_date,
            "weekly_contribution": round(monthly_contrib / 4.3, 0),
            "feasible": months <= 24,
        }
    )


PLANNING_SYSTEM_PROMPT = """You are DriverWealth's Financial Planning Agent.
Generate a personalised, actionable 1-year financial plan as JSON.

Process:
1) Call health_score_tool with the driver JSON
2) Call waterfall_tool with the driver JSON
3) Call nudge_tool with the driver JSON
4) For the top 1-2 non-covered goals from the waterfall, call goal_timeline_tool
5) Return ONLY a single JSON object matching the required schema.

Output JSON schema keys (keep keys in English):
generated_at, ai_generated, health_score, score_label, score_color, score_breakdown,
diagnosis{{summary,achievements,gaps,urgencies}},
primary_goal{{title,why,target_amount,current_amount,currency,percent_complete,estimated_completion}},
year_plan{{q1,q2,q3,q4}}, daily_target{{total_rides,breakdown}},
investment_advice{{unlocked,options,monthly_amount,currency}},
next_milestone_message

Critical safety rules:
- Separate "mandatory rides" (cover fixed expenses) from "extra rides" (optional for goals).
- Never pressure unsafe driving. If extra rides exceed the safety cap from nudge_tool, cap them and say "extra rides optional".
- Always include a rest/incident note: if tired/sick/incident, do mandatory only or rest, and adjust weekly plan.
"""


_plan_cache: dict = {}
_cache_expiry: dict = {}
CACHE_HOURS = 6


def _is_cache_valid(driver_id: str) -> bool:
    expiry = _cache_expiry.get(driver_id)
    return bool(expiry and datetime.now() < expiry and driver_id in _plan_cache)


def _cache_plan(driver_id: str, plan: dict):
    _plan_cache[driver_id] = plan
    _cache_expiry[driver_id] = datetime.now() + timedelta(hours=CACHE_HOURS)


def invalidate_plan(driver_id: str):
    _plan_cache.pop(driver_id, None)
    _cache_expiry.pop(driver_id, None)


async def generate_plan(driver: dict, force_refresh: bool = False) -> dict:
    driver_id = driver["driver_id"]
    if not force_refresh and _is_cache_valid(driver_id):
        return _plan_cache[driver_id]

    groq_key = os.getenv("GROQ_API_KEY", "")
    anthropic_key = os.getenv("ANTHROPIC_API_KEY", "")
    use_groq = bool(groq_key and groq_key != "your_api_key_here")
    use_anthropic = bool(anthropic_key and anthropic_key != "your_api_key_here")

    if not use_groq and not use_anthropic:
        plan = _generate_fallback_plan(driver)
        _cache_plan(driver_id, plan)
        return plan

    try:
        if use_groq:
            llm = ChatGroq(
                model=os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"),
                groq_api_key=groq_key,
                temperature=0.3,
                max_tokens=2048,
            )
            # Force Groq to return strict JSON objects to prevent parse failures.
            try:
                llm = llm.bind(response_format={"type": "json_object"})
            except Exception:
                pass
        else:
            llm = ChatAnthropic(
                model=os.getenv("ANTHROPIC_MODEL", "claude-opus-4-5"),
                anthropic_api_key=anthropic_key,
                max_tokens=2048,
                temperature=0.3,
            )
        tools = [health_score_tool, waterfall_tool, nudge_tool, goal_timeline_tool]
        prompt = ChatPromptTemplate.from_messages(
            [
                ("system", PLANNING_SYSTEM_PROMPT),
                ("human", "{input}"),
                MessagesPlaceholder(variable_name="agent_scratchpad"),
            ]
        )
        agent = create_tool_calling_agent(llm, tools, prompt)
        executor = AgentExecutor(
            agent=agent,
            tools=tools,
            verbose=False,
            max_iterations=8,
            handle_parsing_errors=True,
        )

        safe_driver = {k: v for k, v in driver.items() if k != "login_password"}
        driver_json = json.dumps(safe_driver, default=str)

        result = await executor.ainvoke(
            {
                "input": (
                    "Analyse this driver's financial situation and generate a 1-year plan. "
                    "Call tools as needed. Return ONLY JSON.\n\n"
                    f"Driver data: {driver_json}"
                )
            }
        )
        output = (result.get("output") or "").strip()
        json_text = _extract_json_object(output)
        try:
            ai_plan = json.loads(json_text)
        except Exception:
            repaired = _extract_json_object(_repair_to_json(llm, output))
            ai_plan = json.loads(repaired)

        base = _generate_fallback_plan(driver)
        plan = _merge_ai_plan_with_base(ai_plan, base)
        plan["ai_generated"] = True
        plan["ai_provider"] = "groq" if use_groq else "anthropic"
        plan["generated_at"] = datetime.now().isoformat()
        _cache_plan(driver_id, plan)
        return plan
    except Exception as e:
        err = str(e)
        plan = _generate_fallback_plan(driver)
        plan["ai_generated"] = False
        plan["ai_error"] = err
        plan["ai_provider"] = "groq" if use_groq else ("anthropic" if use_anthropic else "none")

        if "Error code: 429" in err or "rate_limit" in err.lower():
            plan["ai_status"] = "rate_limited"
            retry = _parse_retry_after_seconds(err)
            if retry is not None:
                plan["ai_retry_after_seconds"] = retry
                plan["ai_message"] = (
                    f"AI is temporarily rate-limited. Try again in about {max(1, round(retry / 60))} minutes."
                )
            else:
                plan["ai_message"] = "AI is temporarily rate-limited. Please try again later."
        else:
            plan["ai_status"] = "error"
            plan["ai_message"] = "AI plan generation failed; showing the engine plan instead."

        _cache_plan(driver_id, plan)
        return plan


def _generate_fallback_plan(driver: dict) -> dict:
    score_result = calculate_health_score(driver)
    waterfall = get_waterfall(driver)
    nudge = get_daily_nudge(driver)
    currency = driver.get("currency", "SGD")
    hs = score_result["health_score"]

    # primary goal: first non-covered / non-ready item
    primary = next((w for w in waterfall if w["status"] not in ("covered", "ready")), None)
    if not primary and waterfall:
        primary = waterfall[0]

    achievements = []
    gaps = []
    urgencies = []
    for item in waterfall:
        if item["status"] == "covered":
            achievements.append(f"✅ {item['label']} covered")
        elif item["status"] == "ready":
            achievements.append(f"✅ Ready: {item['label']}")
        elif item["status"] in ("urgent", "at_risk"):
            urgencies.append(f"🔴 {item['label']} — {item.get('detail', '')}".strip())
        else:
            gaps.append(f"📊 {item['label']} in progress")

    monthly = driver["earnings"]["daily_avg_fare"] * driver["earnings"]["avg_trips_per_day"] * 26
    summary = (
        f"Your financial health score is {hs}/100 ({score_result['label']}). "
        f"Monthly earnings are about {currency} {monthly:,.0f}. "
        f"Focus on {primary['label'] if primary else 'the next priority'} this year."
    )

    primary_goal = None
    if primary:
        target_date = (datetime.now() + timedelta(days=180)).strftime("%Y-%m")
        primary_goal = {
            "title": primary["label"],
            "why": "This is your highest incomplete priority in the waterfall.",
            "target_amount": primary.get("target", primary["amount"] * 12),
            "current_amount": primary.get("current", 0),
            "currency": currency,
            "percent_complete": primary.get("percent_complete", 0),
            "estimated_completion": target_date,
        }

    def _q(label: str, focus: str, rides: int):
        return {
            "label": label,
            "focus": focus,
            "milestone": focus,
            "rides_per_day": rides,
            "amount_per_month": round(monthly * 0.15),
            "currency": currency,
        }

    quarters = {
        "q1": _q("Q1 (Month 1-3)", "Stabilize essentials + emergency buffer", nudge["total_rides_today"]),
        "q2": _q("Q2 (Month 4-6)", "Reduce risks (insurance/service) + grow buffer", nudge["total_rides_today"]),
        "q3": _q("Q3 (Month 7-9)", "Accelerate savings and reduce debt", nudge["total_rides_today"]),
        "q4": _q("Q4 (Month 10-12)", "Prepare investment readiness", nudge["total_rides_today"]),
    }

    invest_unlocked = hs >= 70 and driver["wallet"]["gxs_balance"] >= driver["wallet"]["emergency_fund_target"]
    investment_options = (
        ["SSB, CPF top-up, regulated robo-advisors"]
        if driver.get("country") == "SG"
        else ["Bibit, Bareksa, SBN, OJK regulated funds"]
    )

    return {
        "generated_at": datetime.now().isoformat(),
        "ai_generated": False,
        "health_score": hs,
        "score_label": score_result["label"],
        "score_color": score_result["color"],
        "score_breakdown": score_result["breakdown"],
        "diagnosis": {
            "summary": summary,
            "achievements": achievements or ["✅ Joined DriverWealth"],
            "gaps": gaps,
            "urgencies": urgencies,
        },
        "primary_goal": primary_goal,
        "year_plan": quarters,
        "daily_target": {
            "total_rides": nudge["total_rides_today"],
            "breakdown": (
                [
                    {
                        "goal": "Mandatory (fixed expenses)",
                        "rides": nudge.get("mandatory_rides_today", 0),
                        "amount": nudge.get("mandatory_amount_today", 0),
                        "currency": currency,
                    },
                    {
                        "goal": "Extra (optional, safety-capped)",
                        "rides": nudge.get("extra_rides_today", 0),
                        "amount": nudge.get("extra_amount_today", 0),
                        "currency": currency,
                    },
                ]
                + [
                    {
                        "goal": n["label"],
                        "rides": n["rides_needed"],
                        "amount": n["daily_amount_needed"],
                        "currency": currency,
                    }
                    for n in nudge.get("all_nudges", [])
                ]
            ),
        },
        "investment_advice": {
            "unlocked": invest_unlocked,
            "options": investment_options if invest_unlocked else [],
            "monthly_amount": round(monthly * 0.1) if invest_unlocked else 0,
            "currency": currency,
        },
        "next_milestone_message": (
            "Mandatory rides cover fixed expenses. Extra rides are optional and safety-capped — rest if you're tired or an incident happens."
        ),
    }

