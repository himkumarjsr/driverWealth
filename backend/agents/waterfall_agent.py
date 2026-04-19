from datetime import datetime
from .scoring_agent import calculate_health_score


def get_waterfall(driver: dict) -> list:
    wf = []
    is_sg = driver["country"] == "SG"
    currency = driver["currency"]
    monthly = driver["earnings"]["daily_avg_fare"] * driver["earnings"]["avg_trips_per_day"] * 26
    emi = driver["vehicle"]["loan_emi"] + sum(d["emi"] for d in driver.get("other_debts", []))
    days_to_ins = (
        datetime.strptime(driver["vehicle"]["insurance_expiry"], "%Y-%m-%d") - datetime.now()
    ).days
    if emi > 0:
        wf.append(
            {
                "priority": 1,
                "icon": "🚗",
                "label": "Vehicle EMI & Loans",
                "amount": emi,
                "currency": currency,
                "status": "covered" if monthly >= emi else "at_risk",
                "detail": f"{driver['vehicle']['loan_bank']} · {driver['vehicle']['loan_months_left']} months left",
            }
        )
    if days_to_ins <= 60:
        wf.append(
            {
                "priority": 2,
                "icon": "🛡️",
                "label": "Insurance Renewal",
                "amount": round(driver["vehicle"]["insurance_premium"] / 12),
                "currency": currency,
                "status": "urgent" if days_to_ins <= 14 else "upcoming",
                "detail": f"Expires {driver['vehicle']['insurance_expiry']} · {days_to_ins} days",
            }
        )
    if driver["vehicle"]["service_km_due"] < 2000:
        wf.append(
            {
                "priority": 3,
                "icon": "🔧",
                "label": "Car Service",
                "amount": driver["vehicle"]["service_cost"],
                "currency": currency,
                "status": "urgent" if driver["vehicle"]["service_km_due"] < 500 else "upcoming",
                "detail": f"{driver['vehicle']['service_km_due']} km until service",
            }
        )
    em_gap = driver["wallet"]["emergency_fund_target"] - driver["wallet"]["gxs_balance"]
    if em_gap > 0:
        pct = round(
            driver["wallet"]["gxs_balance"] / driver["wallet"]["emergency_fund_target"] * 100
        )
        wf.append(
            {
                "priority": 4,
                "icon": "🛟",
                "label": "Emergency Fund",
                "amount": min(round(em_gap / 6), 500 if is_sg else 750000),
                "currency": currency,
                "status": "building",
                "percent_complete": pct,
                "detail": f"{pct}% of 3-month buffer · GXS Wallet",
            }
        )
    if driver["family"].get("kids"):
        total_fees = sum(k.get("school_fee_per_year", 0) for k in driver["family"]["kids"])
        wf.append(
            {
                "priority": 5,
                "icon": "📚",
                "label": "Education",
                "amount": round(total_fees / 12),
                "currency": currency,
                "status": "building",
                "detail": f"Annual: {currency} {total_fees:,}",
            }
        )
    if calculate_health_score(driver)["health_score"] >= 70 and em_gap <= 0:
        wf.append(
            {
                "priority": 6,
                "icon": "📈",
                "label": "Market Investment",
                "amount": 200 if is_sg else 500000,
                "currency": currency,
                "status": "ready",
                "detail": "StashAway · Syfe · SSB" if is_sg else "Bibit · Bareksa · SBN",
            }
        )
    return wf
