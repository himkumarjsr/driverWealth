import os
from typing import Optional

from fastapi import APIRouter, HTTPException

from ..ai.planner import generate_plan
from ..core.analyser import analyse
from ..core.investment_guide import get_investment_guide
from ..core.scorer import compute_score
from ..data.drivers import DRIVERS

router = APIRouter()
_cache: dict = {}


def _cache_keys_for_driver(driver_id: str) -> list:
    return [k for k in list(_cache.keys()) if k == driver_id or k.startswith(f"{driver_id}_")]


def invalidate_plan_cache(driver_id: str) -> None:
    """Drop cached plans for this driver (e.g. after finance form update)."""
    for k in _cache_keys_for_driver(driver_id):
        _cache.pop(k, None)


@router.get("/{driver_id}")
async def get_plan(driver_id: str, refresh: bool = False, lang: Optional[str] = None):
    driver = DRIVERS.get(driver_id)
    if not driver:
        raise HTTPException(404, "Driver not found")
    finance = driver["finance"]
    if not finance.get("form_completed"):
        raise HTTPException(400, detail="Complete financial form first")

    driver_for_plan = {**driver}
    if lang:
        driver_for_plan["lang"] = lang

    cache_key = f"{driver_id}_{lang or driver.get('lang', 'en')}"
    print(f"\n🔑 Plan requested for {cache_key} | cache={'HIT' if cache_key in _cache and not refresh else 'MISS'}")

    if not refresh and cache_key in _cache:
        return _cache[cache_key]

    print(f"📊 Computing scores for {driver_id}...")
    score = compute_score(finance, driver["currency"])
    analysis = analyse(finance, score, driver_for_plan)

    print(f"🤖 Calling AI for {driver_id} (lang={driver_for_plan.get('lang')})...")
    plan = await generate_plan(driver_for_plan, finance, score, analysis)

    # Avoid "sticky" fallback cache when an AI provider is configured but a transient
    # network/API error produced ai_generated=False. Let the next request retry AI.
    has_ai_key = bool(
        (os.getenv("ANTHROPIC_API_KEY") and os.getenv("ANTHROPIC_API_KEY") not in ("", "your_api_key_here"))
        or (os.getenv("GROQ_API_KEY") and os.getenv("GROQ_API_KEY") not in ("", "your_groq_key_here"))
    )
    should_cache = plan.get("ai_generated") is True or not has_ai_key
    if should_cache:
        _cache[cache_key] = plan

    print(f"✅ Plan ready | ai_generated={plan.get('ai_generated')} | provider={plan.get('ai_provider')}")
    return plan


@router.delete("/{driver_id}/cache")
def clear_cache(driver_id: str):
    for k in _cache_keys_for_driver(driver_id):
        _cache.pop(k, None)
    return {"success": True}


@router.get("/{driver_id}/investments")
def get_investments(driver_id: str):
    """Country-specific investment recommendations."""
    driver = DRIVERS.get(driver_id)
    if not driver:
        raise HTTPException(404, "Driver not found")

    finance = driver.get("finance", {})
    if not finance.get("form_completed"):
        raise HTTPException(400, detail="Complete financial form first")

    score_result = compute_score(finance, driver["currency"])
    em_target = finance.get("monthly_expenses", 0) * finance.get("savings_target_months", 3)
    monthly_surplus = score_result.get("monthly_surplus", 0)

    return get_investment_guide(
        country=driver["country"],
        health_score=score_result["score"],
        monthly_surplus=monthly_surplus,
        savings=finance.get("savings_current", 0),
        em_target=em_target,
        currency=driver["currency"],
    )
