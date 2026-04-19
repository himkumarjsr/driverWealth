from typing import Optional
from fastapi import APIRouter
from ..data.drivers import DRIVERS
from ..agents.scoring_agent import calculate_health_score
from ..agents.badge_agent import get_earned_badges

router = APIRouter()


@router.get("/")
def get_leaderboard(city: Optional[str] = None):
    pool = DRIVERS if not city else [d for d in DRIVERS if d["city"] == city]
    board = []
    for d in pool:
        result = calculate_health_score(d)
        board.append(
            {
                "driver_id": d["driver_id"],
                "name": d["name"],
                "city": d["city"],
                "country": d["country"],
                "currency": d["currency"],
                "avatar": d["avatar"],
                "tier": d["tier"],
                "rating": d["rating"],
                "total_trips": d["total_trips"],
                "health_score": result["health_score"],
                "score_label": result["label"],
                "score_color": result["color"],
                "monthly_earnings": d["earnings"]["daily_avg_fare"]
                * d["earnings"]["avg_trips_per_day"]
                * 26,
                "gxs_balance": d["wallet"]["gxs_balance"],
                "badge_count": len(get_earned_badges(d, result["health_score"])),
            }
        )
    board.sort(key=lambda x: x["health_score"], reverse=True)
    for i, row in enumerate(board):
        row["rank"] = i + 1
    return board


@router.get("/cities")
def get_cities():
    return list(set(d["city"] for d in DRIVERS))
