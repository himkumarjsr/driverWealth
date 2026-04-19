BADGES = [
    {
        "id": "first_save",
        "title": "First Save",
        "emoji": "🥇",
        "rarity": "Common",
        "check": lambda d, s: d["wallet"]["gxs_balance"] > 0,
    },
    {
        "id": "invest_ready",
        "title": "Investment Ready",
        "emoji": "📈",
        "rarity": "Epic",
        "check": lambda d, s: s >= 70,
    },
    {
        "id": "platinum",
        "title": "Platinum Driver",
        "emoji": "👑",
        "rarity": "Legendary",
        "check": lambda d, s: d["tier"] == "Platinum",
    },
    {
        "id": "1k_trips",
        "title": "1K Trips",
        "emoji": "🚗",
        "rarity": "Uncommon",
        "check": lambda d, s: d["total_trips"] >= 1000,
    },
]


def get_earned_badges(driver: dict, health_score: int) -> list:
    return [
        {"id": b["id"], "title": b["title"], "emoji": b["emoji"], "rarity": b["rarity"]}
        for b in BADGES
        if b["check"](driver, health_score)
    ]


def get_locked_badges(driver: dict, health_score: int) -> list:
    return [
        {"id": b["id"], "title": b["title"], "emoji": b["emoji"], "rarity": b["rarity"]}
        for b in BADGES
        if not b["check"](driver, health_score)
    ]
