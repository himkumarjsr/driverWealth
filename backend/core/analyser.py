"""Collect raw financial facts only — calculations live in AI (planner)."""

from datetime import datetime


def analyse(finance: dict, score_result: dict, driver: dict) -> dict:
    """Return raw_facts for the planner. No surplus/priority math here."""

    if not finance.get("form_completed"):
        return {"raw_facts": None}

    avg_trips = finance.get("avg_daily_trips", 0)
    avg_fare = finance.get("avg_fare_per_trip", 0)

    days_to_ins = None
    try:
        expiry = datetime.strptime(finance["insurance_expiry"], "%Y-%m-%d")
        days_to_ins = (expiry - datetime.now()).days
    except Exception:
        pass

    km_done = int(finance.get("current_km", 0) or 0) - int(finance.get("last_service_km", 0) or 0)
    km_to_service = max(0, int(finance.get("service_interval_km", 5000) or 5000) - km_done)

    return {
        "raw_facts": {
            "driver_name": driver["name"],
            "city": driver["city"],
            "country": driver["country"],
            "currency": driver["currency"],
            "language": driver.get("lang", "en"),
            "is_sg": driver["country"] == "SG",
            "monthly_income": finance.get("monthly_income", 0),
            "avg_trips_per_day": avg_trips,
            "avg_fare_per_trip": avg_fare,
            "vehicle_emi": finance.get("vehicle_loan_emi", 0),
            "vehicle_emi_months_left": finance.get("vehicle_loan_months_left", 0),
            "vehicle_loan_bank": finance.get("vehicle_loan_bank"),
            "other_emi": finance.get("other_loan_emi", 0),
            "other_loan_name": finance.get("other_loan_name"),
            "other_emi_months_left": finance.get("other_loan_months_left", 0),
            "monthly_expenses": finance.get("monthly_expenses", 0),
            "insurance_expiry": finance.get("insurance_expiry"),
            "insurance_annual_cost": finance.get("insurance_annual_cost", 0),
            "days_to_insurance": days_to_ins,
            "km_to_service": km_to_service,
            "service_cost": finance.get("service_cost", 0),
            "savings_current": finance.get("savings_current", 0),
            "emergency_fund_months": finance.get("savings_target_months", 3),
            "married": finance.get("married", False),
            "kids": finance.get("kids", 0),
            "school_fee_annual": finance.get("kids_school_fee_annual", 0),
            "has_medical": finance.get("has_medical_insurance", False),
            "medical_provider": finance.get("medical_insurance_provider"),
            "medical_monthly": finance.get("medical_insurance_monthly", 0),
            "has_term": finance.get("has_term_insurance", False),
            "term_provider": finance.get("term_insurance_provider"),
            "term_monthly": finance.get("term_insurance_monthly", 0),
            "term_sum_assured": finance.get("term_insurance_sum_assured", 0),
            "has_bpjs_tk": finance.get("has_bpjs_ketenagakerjaan", False),
            "bpjs_tk_monthly": finance.get("bpjs_ketenagakerjaan_monthly", 0),
            "health_score": score_result.get("score", 0),
            "score_label": score_result.get("label", ""),
            "score_color": score_result.get("color", "#8B949E"),
            "score_breakdown": score_result.get("breakdown", []),
        }
    }
