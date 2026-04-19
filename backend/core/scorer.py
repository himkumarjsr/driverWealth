from datetime import datetime


def compute_score(finance: dict, currency: str) -> dict:
    if not finance.get("form_completed"):
        return {
            "score": 0,
            "label": "Not Assessed",
            "color": "#8B949E",
            "breakdown": [],
            "summary": "Complete your financial profile to get your score.",
        }

    score = 0
    breakdown = []
    monthly_income = finance.get("monthly_income", 0)
    total_emi = finance.get("vehicle_loan_emi", 0) + finance.get("other_loan_emi", 0)
    monthly_expenses = finance.get("monthly_expenses", 0)
    total_monthly_outflow = total_emi + monthly_expenses

    if monthly_income > 0 and total_monthly_outflow > 0:
        ratio = (monthly_income - total_monthly_outflow) / monthly_income
        f1 = max(0, min(25, round(ratio * 25)))
    elif total_monthly_outflow == 0:
        f1 = 20
    else:
        f1 = 0
    score += f1
    breakdown.append(
        {
            "factor": "Income vs Expenses",
            "score": f1,
            "max": 25,
            "detail": f"Surplus: {currency} {max(0, monthly_income - total_monthly_outflow):,.0f}/month",
        }
    )

    savings = finance.get("savings_current", 0)
    target_months = finance.get("savings_target_months", 3)
    em_target = monthly_expenses * target_months
    em_pct = min(savings / em_target, 1.0) if em_target > 0 else 0
    f2 = round(em_pct * 25)
    score += f2
    breakdown.append(
        {
            "factor": "Emergency Fund",
            "score": f2,
            "max": 25,
            "detail": f"{round(em_pct * 100)}% of {target_months}-month buffer",
        }
    )

    try:
        expiry = datetime.strptime(finance["insurance_expiry"], "%Y-%m-%d")
        days_left = (expiry - datetime.now()).days
        if days_left > 60:
            f3 = 20
        elif days_left > 30:
            f3 = 12
        elif days_left > 0:
            f3 = 5
        else:
            f3 = 0
        ins_detail = f"{days_left} days until expiry"
    except Exception:
        f3 = 0
        days_left = 0
        ins_detail = "Expiry date not set"
    score += f3
    breakdown.append(
        {"factor": "Insurance", "score": f3, "max": 20, "detail": ins_detail, "days_left": days_left}
    )

    current_km = finance.get("current_km", 0)
    last_service = finance.get("last_service_km", 0)
    interval = finance.get("service_interval_km", 5000)
    km_since_service = current_km - last_service
    km_remaining = max(0, interval - km_since_service)
    if km_remaining > interval * 0.6:
        f4 = 15
    elif km_remaining > interval * 0.3:
        f4 = 10
    elif km_remaining > 0:
        f4 = 5
    else:
        f4 = 0
    score += f4
    breakdown.append(
        {
            "factor": "Vehicle Health",
            "score": f4,
            "max": 15,
            "detail": f"{km_remaining:,} km until next service",
            "km_remaining": km_remaining,
        }
    )

    if monthly_income > 0:
        debt_ratio = total_emi / monthly_income
        if debt_ratio < 0.3:
            f5 = 15
        elif debt_ratio < 0.5:
            f5 = 10
        elif debt_ratio < 0.7:
            f5 = 5
        else:
            f5 = 0
        debt_detail = f"EMI is {round(debt_ratio * 100)}% of income"
    else:
        f5 = 0
        debt_detail = "Income data missing"
    score += f5
    breakdown.append({"factor": "Debt Load", "score": f5, "max": 15, "detail": debt_detail})

    final = min(score, 100)
    if final >= 80:
        label, color = "Strong 💚", "#00B14F"
    elif final >= 60:
        label, color = "Improving 💙", "#0EA5E9"
    elif final >= 40:
        label, color = "At Risk 💛", "#F59E0B"
    else:
        label, color = "Critical ❤️", "#EF4444"

    return {
        "score": final,
        "label": label,
        "color": color,
        "breakdown": breakdown,
        "em_target": em_target,
        "savings_current": savings,
        "total_emi": total_emi,
        "monthly_surplus": monthly_income - total_monthly_outflow,
        "days_to_insurance": days_left if finance.get("insurance_expiry") else None,
        "km_to_service": km_remaining,
    }
