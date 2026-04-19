from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..core.scorer import compute_score
from ..data.drivers import DRIVERS
from .plan import invalidate_plan_cache

router = APIRouter()


class FinanceForm(BaseModel):
    monthly_income: float
    avg_daily_trips: int
    avg_fare_per_trip: float
    vehicle_loan_emi: float = 0
    vehicle_loan_months_left: int = 0
    vehicle_loan_bank: Optional[str] = None
    other_loan_emi: float = 0
    other_loan_name: Optional[str] = None
    other_loan_months_left: int = 0
    insurance_expiry: str
    insurance_annual_cost: float
    last_service_km: int
    current_km: int
    service_interval_km: int = 5000
    service_cost: float
    savings_current: float
    savings_target_months: int = 3
    monthly_expenses: float
    married: bool = False
    kids: int = 0
    kids_school_fee_annual: float = 0
    has_medical_insurance: bool = False
    medical_insurance_provider: Optional[str] = None
    medical_insurance_monthly: float = 0
    has_term_insurance: bool = False
    term_insurance_provider: Optional[str] = None
    term_insurance_monthly: float = 0
    term_insurance_sum_assured: float = 0
    has_bpjs_ketenagakerjaan: bool = False
    bpjs_ketenagakerjaan_monthly: float = 0


@router.get("/{driver_id}")
def get_driver(driver_id: str):
    driver = DRIVERS.get(driver_id)
    if not driver:
        raise HTTPException(404, "Driver not found")
    d = dict(driver)
    d.pop("password", None)
    return d


@router.get("/{driver_id}/score")
def get_score(driver_id: str):
    driver = DRIVERS.get(driver_id)
    if not driver:
        raise HTTPException(404, "Driver not found")
    return compute_score(driver["finance"], driver["currency"])


@router.post("/{driver_id}/form")
def submit_form(driver_id: str, form: FinanceForm):
    driver = DRIVERS.get(driver_id)
    if not driver:
        raise HTTPException(404, "Driver not found")

    driver["finance"] = {**form.model_dump(), "form_completed": True}
    invalidate_plan_cache(driver_id)
    score = compute_score(driver["finance"], driver["currency"])
    return {
        "success": True,
        "score": score,
        "summary": {
            "achievements_count": 0,
            "gaps_count": 0,
            "daily_rides_target": None,
        },
    }
