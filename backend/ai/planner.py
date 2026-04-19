import json
import os
from datetime import datetime

from langchain_core.messages import HumanMessage


def _get_llm():
    ant_key = os.getenv("ANTHROPIC_API_KEY", "")
    groq_key = os.getenv("GROQ_API_KEY", "")
    model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    if ant_key and ant_key not in ("", "your_api_key_here"):
        from langchain_anthropic import ChatAnthropic

        return (
            ChatAnthropic(
                model="claude-opus-4-5",
                anthropic_api_key=ant_key,
                max_tokens=2500,
                temperature=0.3,
            ),
            "claude-opus-4-5 (Anthropic)",
        )

    if groq_key and groq_key not in ("", "your_groq_key_here"):
        from langchain_groq import ChatGroq

        return ChatGroq(model=model, groq_api_key=groq_key, max_tokens=2500, temperature=0.3), model

    return None, "none"


def _insurance_lines(f: dict, cur: str) -> tuple:
    if f.get("has_medical"):
        med = f"YES — {(f.get('medical_provider') or 'covered')} {cur} {float(f.get('medical_monthly') or 0):,.0f}/month"
    else:
        med = "NO — NOT COVERED"
    if f.get("has_term"):
        term = (
            f"YES — {(f.get('term_provider') or 'covered')} sum assured {cur} "
            f"{float(f.get('term_sum_assured') or 0):,.0f}"
        )
    else:
        term = "NO — NOT COVERED"
    if f.get("has_bpjs_tk"):
        bpjs = f"YES — {cur} {float(f.get('bpjs_tk_monthly') or 0):,.0f}/month"
    else:
        bpjs = "NO"
    return med, term, bpjs


def _prompt(f: dict) -> str:
    cur = f["currency"]
    lang = f.get("language", "en")
    is_id = not f["is_sg"]

    lang_rule = {
        "id": "Write ALL text values in Bahasa Indonesia.",
        "ms": "Write ALL text values in Bahasa Melayu.",
        "zh": "Write ALL text values in Mandarin Chinese.",
        "en": "Write ALL text values in English.",
    }.get(lang, "Write ALL text values in English.")

    invest = (
        "ORI/SBR ~6.5%/yr (govt) | Reksadana pasar uang Bibit/Bareksa ~4.5-5.5%/yr (OJK) | "
        "Deposito BCA/BRI ~4.25-4.75%/yr (LPS) | BPJS Ketenagakerjaan JHT ~3.5-4%/yr + accident | "
        "Sukuk Tabungan ~6.25%/yr (syariah)"
    ) if is_id else (
        "SSB ~3.0-3.5%/yr | CPF SA top-up ~4%/yr + relief | T-bills ~3.5-3.8%/yr | "
        "StashAway Simple ~3.3-3.6%/yr | Endowus Cash Smart ~3.2-3.5%/yr"
    )

    term_compare = (
        "Prudential PRUterm / AIA A-Life / Allianz — Lifepal.co.id"
    ) if is_id else ("AIA / Prudential / NTUC Income — compareFirst.sg")

    med_line, term_line, bpjs_line = _insurance_lines(f, cur)

    return f"""You are DriverWealth AI — a financial advisor for Grab drivers.

{lang_rule}
JSON keys stay in English. Only string VALUES follow the language rule above.

━━━ RAW FINANCIAL DATA ━━━
Driver: {f['driver_name']}, {f['city']}, {f['country']}
Currency: {cur}

EARNINGS:
  Monthly income:    {cur} {float(f['monthly_income']):,.0f}
  Avg trips/day:     {f['avg_trips_per_day']}
  Avg fare/trip:     {cur} {float(f['avg_fare_per_trip']):,.0f}

MONTHLY FIXED COSTS:
  Vehicle EMI:       {cur} {float(f['vehicle_emi']):,.0f}/month → {f['vehicle_loan_bank'] or 'bank'}, {f['vehicle_emi_months_left']} months left
  Other loan EMI:    {cur} {float(f['other_emi']):,.0f}/month → {f['other_loan_name'] or 'other'}, {f['other_emi_months_left']} months left
  Living expenses:   {cur} {float(f['monthly_expenses']):,.0f}/month (rent+food+utilities, NOT loans)

VEHICLE:
  Insurance expires: {f['insurance_expiry']} = {f['days_to_insurance']} days from today
  Annual renewal:    {cur} {float(f['insurance_annual_cost']):,.0f}
  Km to service:     {int(f['km_to_service']):,} km remaining
  Service cost:      {cur} {float(f['service_cost']):,.0f}

SAVINGS:
  Current savings:   {cur} {float(f['savings_current']):,.0f}
  Emergency target:  {f['emergency_fund_months']} months of living expenses

FAMILY:
  Married: {f['married']} | Kids: {f['kids']} | School fees: {cur} {float(f['school_fee_annual']):,.0f}/year

INSURANCE:
  Medical:   {med_line}
  Term life: {term_line}
  BPJS TK:   {bpjs_line}

HEALTH SCORE: {f['health_score']}/100 ({f['score_label']})

━━━ INVESTMENT OPTIONS ({f['country']}) ━━━
{invest}

Term insurance compare: {term_compare}

━━━ YOUR TASK ━━━

Do these calculations yourself:

1. SURPLUS = monthly_income − vehicle_emi − other_emi − monthly_expenses
   (only money available to save or invest after fixed costs)

2. EXTRA RIDES: driver can add at most +2 rides/day above current {f['avg_trips_per_day']}.
   extra_monthly = 2 × avg_fare × 26 working days

3. EMERGENCY FUND TARGET = monthly_expenses × emergency_fund_months
   Gap = target − savings_current

4. For each goal, compute months at surplus-only vs months with surplus + extra_monthly.
   Never imply the driver can save more per month than their surplus (except extra ride income).

5. PRIORITIES (typical order):
   a. Vehicle insurance if expiring soon — use savings first, then surplus + extra rides toward gap
   b. Medical if not covered
   c. Term life if (married or kids>0) and no term cover — from surplus
   d. Emergency fund
   e. Education if kids and school fees
   f. Investing only if score ≥ 70 AND emergency fund target met

RETURN ONLY VALID JSON — no markdown fences, no text before {{. Start with {{:

{{
  "surplus_calculation": {{
    "monthly_income": <number>,
    "total_emi": <vehicle_emi + other_emi>,
    "monthly_expenses": <number>,
    "surplus": <number>,
    "surplus_text": "<one short line in driver language>",
    "extra_rides_monthly": <number>,
    "extra_rides_text": "<one short line in driver language>"
  }},

  "health_score_story": "<2-3 sentences>",

  "achievements": ["<string with numbers>", "..."],

  "gaps": [
    {{"type": "urgent|warning|building", "title": "<short>", "detail": "<specific numbers>"}}
  ],

  "priorities": [
    {{
      "rank": 1,
      "icon": "<emoji>",
      "label": "<goal>",
      "status": "urgent|warning|building|ready",
      "total_cost": <number or 0>,
      "savings_usable": <number>,
      "gap": <number>,
      "from_surplus": <number per month>,
      "extra_rides_needed": <0, 1, or 2 only>,
      "total_rides_today": <avg_trips + extra_rides_needed>,
      "months_without_extra": <number>,
      "months_with_extra": <number>,
      "action": "<plain instruction with amounts>"
    }}
  ],

  "surplus_split": [
    {{"label": "<goal>", "amount": <per month>, "pct": <0-100>}}
  ],

  "today_target": {{
    "current": <number>,
    "extra": <0-2>,
    "total": <number>,
    "for_goal": "<short>",
    "extra_earns": <number per day from extra rides only>
  }},

  "one_year_plan": [
    {{"quarter": "Q1", "months": "1-3", "focus": "<text>", "milestone": "<text>", "rides_per_day": <number>}}
  ],

  "investment": {{
    "unlocked": <true|false>,
    "top_pick": "<string or null>",
    "top_pick_return": "<string or null>",
    "how_to_start": "<string or null>",
    "locked_reason": "<string or null>"
  }},

  "daily_nudge": "<one motivating sentence with exact ride count today>"
}}
"""


def _parse(raw: str) -> dict:
    text = raw.strip()
    if "```" in text:
        for part in text.split("```"):
            p = part.strip().lstrip("json").strip()
            if p.startswith("{"):
                text = p
                break
    s, e = text.find("{"), text.rfind("}") + 1
    if s >= 0 and e > s:
        return json.loads(text[s:e])
    raise ValueError("No JSON in model response")


def _static_playbook(country: str) -> list:
    if country == "SG":
        return [
            {"name": "Singapore Savings Bonds (SSB)", "why": "Government-backed, step-up coupons", "risk": "low"},
            {"name": "CPF top-ups", "why": "Long-term floor returns + possible relief", "risk": "low"},
        ]
    return [
        {"name": "SBN / ORI", "why": "Government retail bonds", "risk": "low"},
        {"name": "OJK money-market funds", "why": "Regulated, short duration", "risk": "low–medium"},
    ]


def _enrich_plan(data: dict, score: dict, driver: dict, finance: dict, facts: dict) -> dict:
    """Map AI JSON + raw facts into the shape the React app already expects."""
    cur = facts["currency"]
    sc = data.get("surplus_calculation") or {}
    surplus = float(sc.get("surplus", 0) or 0)
    allocation = {}
    for row in data.get("surplus_split") or []:
        lbl = row.get("label") or ""
        if lbl:
            allocation[lbl] = float(row.get("amount", 0) or 0)
    alloc_sum = sum(allocation.values())
    surplus_plan = {
        "monthly_income": float(sc.get("monthly_income", facts["monthly_income"]) or 0),
        "total_emi": float(sc.get("total_emi", facts["vehicle_emi"] + facts["other_emi"]) or 0),
        "monthly_expenses": float(sc.get("monthly_expenses", facts["monthly_expenses"]) or 0),
        "surplus": surplus,
        "extra_income_per_month": float(sc.get("extra_rides_monthly", 0) or 0),
        "currency": cur,
        "allocation": allocation,
        "remaining_unallocated": max(0.0, surplus - alloc_sum),
        "note": sc.get("surplus_text") or sc.get("extra_rides_text") or "",
    }

    tt = data.get("today_target") or {}
    current = int(tt.get("current", facts["avg_trips_per_day"]) or 0) or 1
    extra = min(2, int(tt.get("extra", 0) or 0))
    total = int(tt.get("total", current + extra) or current + extra)
    fare = float(facts.get("avg_fare_per_trip", 1) or 1)
    daily_target = {
        "current_trips": current,
        "extra_rides": extra,
        "total_rides": total,
        "currency": cur,
        "for_goal": tt.get("for_goal", ""),
        "breakdown": [
            {
                "goal": tt.get("for_goal", "Today"),
                "rides": total,
                "amount": round(total * fare),
                "currency": cur,
            }
        ],
        "estimated_earnings": round(total * fare),
    }

    extra_rides_plan = []
    for p in data.get("priorities") or []:
        extra_rides_plan.append(
            {
                "goal": p.get("label", "Goal"),
                "message": p.get("action", ""),
                "currency": cur,
                "extra_rides_per_day_vs_current": min(2, int(p.get("extra_rides_needed", 0) or 0)),
                "monthly_amount": float(p.get("from_surplus", 0) or 0),
                "rides_per_month": None,
            }
        )

    inv = data.get("investment") or {}
    suggested = round(max(0, surplus - alloc_sum) * 0.15) if surplus > 0 else 0

    pri = data.get("priorities") or []
    primary = pri[0] if pri else {}
    primary_label = primary.get("label") if isinstance(primary, dict) else str(primary)

    one_year = []
    for q in data.get("one_year_plan") or []:
        one_year.append(
            {
                "quarter": f"{q.get('quarter', '')} ({q.get('months', '')})".strip(),
                "goal": q.get("focus", ""),
                "action": (
                    f"~{q.get('rides_per_day')} rides/day"
                    if q.get("rides_per_day") is not None
                    else ""
                ),
                "milestone": q.get("milestone", ""),
            }
        )

    inv_msg = ""
    if inv.get("unlocked"):
        inv_msg = f"{inv.get('top_pick') or 'Review options'} — {inv.get('how_to_start') or ''}".strip()
    else:
        inv_msg = inv.get("locked_reason") or "Build your emergency fund first."

    out = {
        **data,
        "health_score": int(facts.get("health_score", score.get("score", 0))),
        "score_label": facts.get("score_label", score.get("label", "")),
        "score_color": facts.get("score_color", score.get("color", "#8B949E")),
        "score_breakdown": facts.get("score_breakdown", score.get("breakdown", [])),
        "source_snapshot": {
            "driver_id": driver.get("driver_id"),
            "monthly_income": finance.get("monthly_income"),
            "monthly_expenses": finance.get("monthly_expenses"),
            "vehicle_loan_emi": finance.get("vehicle_loan_emi"),
            "other_loan_emi": finance.get("other_loan_emi"),
            "savings_current": finance.get("savings_current"),
            "score": score.get("score"),
            "monthly_surplus": sc.get("surplus"),
            "days_to_insurance": facts.get("days_to_insurance"),
            "km_to_service": facts.get("km_to_service"),
        },
        "health_score_story_en": "",
        "achievements_narrative": " | ".join(data.get("achievements") or []),
        "achievements_narrative_en": "",
        "gaps_narrative": " | ".join((g.get("title") or "") for g in (data.get("gaps") or [])),
        "gaps_narrative_en": "",
        "primary_focus": primary_label or "Stay on plan",
        "primary_focus_en": "",
        "one_year_plan_en": [],
        "daily_target": daily_target,
        "daily_nudge_en": "",
        "investment_message": inv_msg[:500],
        "investment_message_en": "",
        "rides_savings_advice": sc.get("extra_rides_text", ""),
        "rides_savings_advice_en": "",
        "investment_advice": inv.get("how_to_start") or "",
        "investment_advice_en": "",
        "extra_rides_plan": extra_rides_plan,
        "savings_plan": {
            "suggested_monthly_save": suggested,
            "currency": cur,
            "note": "From remaining surplus after AI split — rule of thumb.",
        },
        "investment_playbook": _static_playbook(facts.get("country", "SG")),
        "surplus_plan": surplus_plan,
    }
    return out


def _fallback(f: dict, score: dict, driver: dict = None) -> dict:
    lang = f.get("language", "en")
    cur = f.get("currency", "SGD")
    trips = int(f.get("avg_trips_per_day", 10) or 10)
    fare = float(f.get("avg_fare_per_trip", 10) or 10)
    surplus = (
        float(f.get("monthly_income", 0) or 0)
        - float(f.get("vehicle_emi", 0) or 0)
        - float(f.get("other_emi", 0) or 0)
        - float(f.get("monthly_expenses", 0) or 0)
    )
    extra = round(2 * fare * 26)
    nudge = {
        "id": f"Lakukan {trips + 2} perjalanan hari ini ({trips} biasa + 2 ekstra). Tiap ekstra ~{cur} {fare:,.0f}.",
        "en": f"Do {trips + 2} rides today ({trips} regular + 2 extra). Each extra earns ~{cur} {fare:,.0f}.",
        "ms": f"Buat {trips + 2} perjalanan hari ini ({trips} biasa + 2 ekstra).",
        "zh": f"今天完成 {trips + 2} 次行程（{trips} 常规 + 2 额外）。",
    }.get(lang, f"Do {trips + 2} rides today.")

    data = {
        "surplus_calculation": {
            "monthly_income": f.get("monthly_income", 0),
            "total_emi": f.get("vehicle_emi", 0) + f.get("other_emi", 0),
            "monthly_expenses": f.get("monthly_expenses", 0),
            "surplus": surplus,
            "surplus_text": f"Surplus: {cur} {surplus:,.0f}/month",
            "extra_rides_monthly": extra,
            "extra_rides_text": f"+2 rides/day ≈ {cur} {extra:,.0f}/month extra",
        },
        "health_score_story": f"Skor {f.get('health_score', 0)}/100. Tambahkan kunci Groq untuk analisis AI lengkap."
        if lang == "id"
        else f"Health score {f.get('health_score', 0)}/100. Add Groq API key for full AI analysis.",
        "achievements": [],
        "gaps": [],
        "priorities": [],
        "surplus_split": [],
        "today_target": {
            "current": trips,
            "extra": 2,
            "total": trips + 2,
            "for_goal": "Emergency fund" if lang == "en" else "Dana darurat",
            "extra_earns": round(2 * fare),
        },
        "one_year_plan": [],
        "investment": {
            "unlocked": False,
            "top_pick": None,
            "top_pick_return": None,
            "how_to_start": None,
            "locked_reason": "Complete emergency fund first."
            if lang == "en"
            else "Selesaikan dana darurat terlebih dahulu.",
        },
        "daily_nudge": nudge,
    }
    d = driver if driver else {"driver_id": None, "lang": lang}
    return _enrich_plan(data, score, d, {}, f)


async def generate_plan(driver: dict, finance: dict, score: dict, analysis: dict) -> dict:
    facts = analysis.get("raw_facts")
    if not facts:
        stub = {
            "language": driver.get("lang", "en"),
            "currency": driver.get("currency", "SGD"),
            "avg_trips_per_day": finance.get("avg_daily_trips", 10),
            "avg_fare_per_trip": finance.get("avg_fare_per_trip", 10),
            "health_score": score.get("score", 0),
            "score_label": score.get("label", ""),
            "score_color": score.get("color", "#8B949E"),
            "score_breakdown": score.get("breakdown", []),
            "monthly_income": 0,
            "vehicle_emi": 0,
            "other_emi": 0,
            "monthly_expenses": 0,
        }
        out = _fallback(stub, score, driver)
        out["generated_at"] = datetime.now().isoformat()
        return out

    llm, provider = _get_llm()
    if llm is None:
        out = _fallback(facts, score, driver)
        out["ai_generated"] = False
        out["ai_provider"] = None
        out["generated_at"] = datetime.now().isoformat()
        return out

    try:
        response = await llm.ainvoke([HumanMessage(content=_prompt(facts))])
        data = _parse(response.content)
        merged = _enrich_plan(data, score, driver, finance, facts)
        merged["ai_generated"] = True
        merged["ai_provider"] = provider
        merged["generated_at"] = datetime.now().isoformat()
        return merged
    except Exception as e:
        out = _fallback(facts, score, driver)
        out["ai_error"] = str(e)[:200]
        out["ai_generated"] = False
        out["ai_provider"] = None
        return out
