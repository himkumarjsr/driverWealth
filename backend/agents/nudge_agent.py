from datetime import datetime
from .waterfall_agent import get_waterfall


def get_daily_nudge(driver: dict) -> dict:
    avg_fare = driver["earnings"]["daily_avg_fare"]
    avg_trips_per_day = driver["earnings"].get("avg_trips_per_day", 0) or 0
    today = datetime.now()
    days_in_month = (
        (datetime(today.year, today.month % 12 + 1, 1) - datetime(today.year, today.month, 1)).days
        if today.month < 12
        else 31
    )
    days_left = max(1, days_in_month - today.day + 1)
    currency = driver["currency"]
    waterfall = get_waterfall(driver)
    active = [w for w in waterfall if w["status"] in ("at_risk", "urgent", "building")]

    # Fixed monthly expenses (minimum): living + EMIs + school + insurance/service sinking funds.
    budget = driver.get("budget", {}) or {}
    living_monthly = float(budget.get("monthly_living_expenses", 0) or 0)
    emi_monthly = float(driver["vehicle"].get("loan_emi", 0) or 0) + sum(
        float(d.get("emi", 0) or 0) for d in driver.get("other_debts", [])
    )
    school_monthly = 0.0
    if driver.get("family", {}).get("kids"):
        school_monthly = sum(float(k.get("school_fee_per_year", 0) or 0) for k in driver["family"]["kids"]) / 12.0
    # Allow driver-provided overrides from onboarding.
    insurance_yearly = float(
        budget.get("insurance_yearly", driver["vehicle"].get("insurance_premium", 0) or 0) or 0
    )
    insurance_sinking_monthly = insurance_yearly / 12.0

    service_monthly_override = float(budget.get("service_monthly", 0) or 0)
    # Service sinking: spread over 6 months (conservative) unless explicit monthly is provided.
    service_sinking_monthly = (
        service_monthly_override if service_monthly_override > 0 else float(driver["vehicle"].get("service_cost", 0) or 0) / 6.0
    )

    road_tax_yearly = float(budget.get("road_tax_yearly", 0) or 0)
    road_tax_sinking_monthly = road_tax_yearly / 12.0

    fixed_monthly_total = round(
        living_monthly
        + emi_monthly
        + school_monthly
        + insurance_sinking_monthly
        + service_sinking_monthly
        + road_tax_sinking_monthly
    )
    mandatory_amount_today = round(fixed_monthly_total / days_left) if fixed_monthly_total > 0 else 0
    mandatory_rides_today = max(0, round(mandatory_amount_today / avg_fare)) if avg_fare > 0 else 0

    nudges = []

    # Extra items exclude the expenses already counted in mandatory (insurance/service/EMI/education).
    excluded_labels = {"Vehicle EMI & Loans", "Insurance Renewal", "Car Service", "Education"}
    extra_items = [w for w in active if w.get("label") not in excluded_labels]

    for item in extra_items:
        daily_needed = round(item["amount"] / days_left)
        rides_needed = max(1, round(daily_needed / avg_fare))
        nudges.append(
            {
                "priority": item["priority"],
                "icon": item["icon"],
                "label": item["label"],
                "rides_needed": rides_needed,
                "daily_amount_needed": daily_needed,
                "estimated_earnings": round(rides_needed * avg_fare),
                "currency": currency,
                "status": item["status"],
            }
        )
    nudges.sort(key=lambda x: x["priority"])

    extra_rides_uncapped = sum(n["rides_needed"] for n in nudges)
    extra_amount_uncapped = sum(n["daily_amount_needed"] for n in nudges)

    # Safety cap: extra rides are OPTIONAL and must not push unsafe workload.
    # - cap extra rides to ~35% of normal day, max 6
    # - cap total rides to a hard ceiling (default 22)
    max_extra_rides = int(budget.get("max_extra_rides_per_day", 0) or 0)
    if max_extra_rides <= 0:
        max_extra_rides = max(2, min(6, round(avg_trips_per_day * 0.35))) if avg_trips_per_day > 0 else 2
    hard_total_cap = int(budget.get("hard_total_rides_cap", 22) or 22)
    hard_total_cap = max(8, min(28, hard_total_cap))

    # If mandatory alone exceeds safe cap, clamp for safety and flag it.
    mandatory_over_cap = mandatory_rides_today > hard_total_cap
    mandatory_rides_uncapped = mandatory_rides_today
    if mandatory_over_cap:
        mandatory_rides_today = hard_total_cap
        mandatory_amount_today = round(mandatory_rides_today * avg_fare)

    allowed_extra_by_total = max(0, hard_total_cap - mandatory_rides_today)
    allowed_extra = min(max_extra_rides, allowed_extra_by_total)
    extra_rides_today = min(extra_rides_uncapped, allowed_extra)
    extra_amount_today = round(extra_rides_today * avg_fare)
    total_rides_today = mandatory_rides_today + extra_rides_today
    capped = extra_rides_uncapped > extra_rides_today

    return {
        "primary": nudges[0] if nudges else None,
        "all_nudges": nudges,
        "fixed_expenses_monthly": {
            "living": round(living_monthly),
            "emi_and_loans": round(emi_monthly),
            "school": round(school_monthly),
            "insurance_sinking": round(insurance_sinking_monthly),
            "service_sinking": round(service_sinking_monthly),
            "road_tax_sinking": round(road_tax_sinking_monthly),
            "total": fixed_monthly_total,
            "currency": currency,
        },
        "mandatory_rides_today": mandatory_rides_today,
        "mandatory_amount_today": mandatory_amount_today,
        "extra_rides_today": extra_rides_today,
        "extra_amount_today": extra_amount_today,
        "total_rides_today": total_rides_today,
        "total_amount_today": mandatory_amount_today + extra_amount_today,
        "safety": {
            "capped": capped or mandatory_over_cap,
            "max_extra_rides_per_day": max_extra_rides,
            "hard_total_rides_cap": hard_total_cap,
            "extra_rides_uncapped": extra_rides_uncapped,
            "mandatory_rides_uncapped": mandatory_rides_uncapped,
            "mandatory_over_cap": mandatory_over_cap,
        },
        "guidance": (
            "Mandatory rides cover fixed expenses (living + EMI + school + insurance/service/road tax funds). "
            "Extra rides are optional and safety-capped—skip extra rides if you're tired/sick or an incident happens."
            + (
                " Your expenses imply an unsafe workload; reduce expenses or extend timelines."
                if mandatory_over_cap
                else ""
            )
        ),
        "currency": currency,
        "avg_fare": avg_fare,
        "avg_trips_per_day": avg_trips_per_day,
    }
