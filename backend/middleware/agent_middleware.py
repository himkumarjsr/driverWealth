from datetime import datetime
from ..agents.scoring_agent import calculate_health_score, get_improvement_suggestions
from ..agents.waterfall_agent import get_waterfall
from ..agents.nudge_agent import get_daily_nudge
from ..agents.badge_agent import get_earned_badges, get_locked_badges
from ..data.drivers import DRIVERS_BY_ID


def build_agent_context(driver_id: str):
    driver = DRIVERS_BY_ID.get(driver_id)
    if not driver:
        return None
    score_result = calculate_health_score(driver)
    suggestions = get_improvement_suggestions(driver, score_result)
    waterfall = get_waterfall(driver)
    nudge = get_daily_nudge(driver)
    earned_badges = get_earned_badges(driver, score_result["health_score"])
    locked_badges = get_locked_badges(driver, score_result["health_score"])
    # Option A: live calculation is the source of truth.
    driver.setdefault("score", {})
    driver["score"]["health_score"] = score_result["health_score"]
    driver["score"]["last_updated"] = datetime.now().isoformat()
    return {
        "driver": driver,
        "health_score": score_result["health_score"],
        "score_label": score_result["label"],
        "score_color": score_result["color"],
        "breakdown": score_result["breakdown"],
        "score_suggestions": suggestions,
        "waterfall": waterfall,
        "nudge": nudge,
        "badges": {"earned": earned_badges, "locked": locked_badges},
    }
