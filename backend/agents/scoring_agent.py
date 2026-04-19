from datetime import datetime


def calculate_health_score(driver: dict) -> dict:
    score = 0
    breakdown = []
    monthly = driver["earnings"]["daily_avg_fare"] * driver["earnings"]["avg_trips_per_day"] * 26
    emi = driver["vehicle"]["loan_emi"] + sum(d["emi"] for d in driver.get("other_debts", []))
    emi_pts = 25 if emi == 0 else max(0, round(min((monthly - emi) / monthly, 1.0) * 25))
    score += emi_pts
    breakdown.append({"label": "EMI Coverage", "score": emi_pts, "max": 25})
    days_left = (
        datetime.strptime(driver["vehicle"]["insurance_expiry"], "%Y-%m-%d") - datetime.now()
    ).days
    ins_pts = 20 if days_left > 60 else 12 if days_left > 30 else 5 if days_left > 0 else 0
    score += ins_pts
    breakdown.append(
        {"label": "Insurance", "score": ins_pts, "max": 20, "days_to_expiry": days_left}
    )
    em_pct = min(driver["wallet"]["gxs_balance"] / driver["wallet"]["emergency_fund_target"], 1.0)
    em_pts = round(em_pct * 25)
    score += em_pts
    breakdown.append(
        {"label": "Emergency Fund", "score": em_pts, "max": 25, "percent": round(em_pct * 100)}
    )
    hist = driver["earnings"]["monthly_history"]
    avg = sum(hist) / len(hist)
    variance = sum((x - avg) ** 2 for x in hist) / len(hist)
    cv = (variance**0.5) / avg if avg > 0 else 1
    con_pts = round(max(0, 1 - cv * 2) * 15)
    score += con_pts
    breakdown.append({"label": "Consistency", "score": con_pts, "max": 15})
    km = driver["vehicle"]["service_km_due"]
    veh_pts = 15 if km > 3000 else 10 if km > 1500 else 5 if km > 0 else 0
    score += veh_pts
    breakdown.append({"label": "Vehicle Health", "score": veh_pts, "max": 15})
    final = min(score, 100)
    if final >= 80:
        label, color = "Strong", "#00B14F"
    elif final >= 60:
        label, color = "Improving", "#0EA5E9"
    elif final >= 40:
        label, color = "At Risk", "#F59E0B"
    else:
        label, color = "Critical", "#EF4444"
    return {"health_score": final, "label": label, "color": color, "breakdown": breakdown}


def get_improvement_suggestions(driver: dict, score_result: dict) -> list:
    suggestions = []
    breakdown = {item["label"]: item for item in score_result.get("breakdown", [])}
    currency = driver.get("currency", "SGD")

    insurance = breakdown.get("Insurance", {})
    if insurance.get("days_to_expiry", 999) <= 30:
        suggestions.append(
            {
                "title": "Insurance is due soon",
                "action": f"Set aside about {currency} {round(driver['vehicle']['insurance_premium'] / 12)} this month.",
                "impact": "+7 to +15 score",
            }
        )

    emergency = breakdown.get("Emergency Fund", {})
    if emergency.get("percent", 100) < 50:
        target = driver["wallet"]["emergency_fund_target"]
        current = driver["wallet"]["gxs_balance"]
        monthly = max(round((target - current) / 6), 0)
        suggestions.append(
            {
                "title": "Grow emergency fund faster",
                "action": f"Auto-save around {currency} {monthly} per month until you reach 50% of target.",
                "impact": "+5 to +12 score",
            }
        )

    vehicle = breakdown.get("Vehicle Health", {})
    if vehicle.get("score", 15) < 15:
        suggestions.append(
            {
                "title": "Plan vehicle service early",
                "action": f"Book service before {driver['vehicle']['service_km_due']} km remaining becomes urgent.",
                "impact": "+3 to +8 score",
            }
        )

    emi = breakdown.get("EMI Coverage", {})
    if emi.get("score", 25) < 22:
        suggestions.append(
            {
                "title": "Protect EMI buffer",
                "action": "Try 1-2 extra rides on high-demand days and reserve that amount only for loans.",
                "impact": "+3 to +6 score",
            }
        )

    if not suggestions:
        suggestions.append(
            {
                "title": "Keep momentum",
                "action": "Your score is stable. Maintain savings discipline and review priorities weekly.",
                "impact": "Maintain strong score",
            }
        )

    return suggestions[:3]
