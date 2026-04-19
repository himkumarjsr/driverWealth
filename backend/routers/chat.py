from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..data.drivers import DRIVERS_BY_ID
from ..agents.chat_agent import chat, clear_history
from ..agents.scoring_agent import calculate_health_score
from ..agents.waterfall_agent import get_waterfall

router = APIRouter()


class ChatRequest(BaseModel):
    message: str


@router.post("/{driver_id}")
async def send_message(driver_id: str, req: ChatRequest):
    driver = DRIVERS_BY_ID.get(driver_id)
    if not driver:
        raise HTTPException(404, "Driver not found")
    score = calculate_health_score(driver)
    reply = await chat(driver, req.message, get_waterfall(driver), score["health_score"])
    return {"reply": reply, "lang": driver["lang"]}


@router.delete("/{driver_id}/history")
def reset_history(driver_id: str):
    clear_history(driver_id)
    return {"success": True}
