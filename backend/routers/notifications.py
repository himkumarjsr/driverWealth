from fastapi import APIRouter, HTTPException
from ..middleware.agent_middleware import build_agent_context

router = APIRouter()


@router.get("/{driver_id}")
def get_notifications(driver_id: str):
    ctx = build_agent_context(driver_id)
    if not ctx:
        raise HTTPException(404, "Driver not found")
    n = []
    if ctx["nudge"]["primary"]:
        p = ctx["nudge"]["primary"]
        n.append(
            {
                "id": "nudge_primary",
                "type": "nudge",
                "icon": p["icon"],
                "title": "Today's Ride Target",
                "message": f"{p['label']} — {p['rides_needed']} rides",
                "urgent": p["priority"] == 1,
                "time": "Now",
            }
        )
    n.append(
        {
            "id": "health_score",
            "type": "info",
            "icon": "💚",
            "title": "Health Score",
            "message": f"{ctx['health_score']}/100 — {ctx['score_label']}",
            "urgent": ctx["health_score"] < 40,
            "time": "Today",
        }
    )
    return n
