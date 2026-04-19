from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..data.drivers import DRIVERS

router = APIRouter()


class LoginRequest(BaseModel):
    driver_id: str
    password: str


@router.post("/login")
def login(req: LoginRequest):
    driver = DRIVERS.get(req.driver_id.upper())
    if not driver:
        raise HTTPException(401, detail="Driver ID not found")
    if driver["password"].lower() != req.password.lower():
        raise HTTPException(401, detail="Incorrect vehicle number")

    return {
        "success": True,
        "driver_id": driver["driver_id"],
        "name": driver["name"],
        "avatar": driver["avatar"],
        "lang": driver["lang"],
        "country": driver["country"],
        "currency": driver["currency"],
        "city": driver["city"],
        "total_trips": driver["total_trips"],
        "rating": driver["rating"],
        "form_completed": driver["finance"].get("form_completed", False),
    }
