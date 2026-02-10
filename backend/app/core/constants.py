# XP awarded per correct answer, by difficulty level
XP_PER_CORRECT = {
    1: 10,
    2: 15,
    3: 25,
    4: 40,
    5: 60,
}

# Bonus XP for consecutive correct answers within a quiz
STREAK_BONUS = {
    3: 5,
    5: 15,
    7: 30,
    10: 50,
}

SPEED_BONUS_THRESHOLD_SECONDS = 30
SPEED_BONUS_XP = 5

QUIZ_COMPLETION_BONUS = 20
PERFECT_QUIZ_BONUS = 50
DAILY_FIRST_QUIZ_BONUS = 25

HINT_PENALTY_MULTIPLIER = 0.5
SOLUTION_VIEWED_MULTIPLIER = 0.0

# Daily streak milestone bonuses
DAILY_STREAK_BONUSES = {
    3: 15,
    7: 50,
    14: 100,
    30: 250,
    60: 500,
    100: 1000,
}

# Level titles
LEVEL_TITLES = {
    1: "Maths Newbie",
    3: "Number Novice",
    5: "Number Cruncher",
    8: "Problem Solver",
    10: "Equation Explorer",
    13: "Formula Fighter",
    15: "Pattern Pro",
    18: "Shape Shifter",
    20: "Algebra Ace",
    25: "Geometry Guru",
    30: "Statistics Star",
    35: "Maths Maverick",
    40: "Proof Master",
    45: "Maths Wizard",
    50: "GCSE Legend",
}


def xp_for_level(level: int) -> int:
    """Total XP required to reach a given level."""
    if level <= 1:
        return 0
    return int(100 * level * (level - 1) / 2)


def level_for_xp(total_xp: int) -> int:
    """Calculate level from total XP."""
    level = 1
    while xp_for_level(level + 1) <= total_xp:
        level += 1
    return level


def get_level_title(level: int) -> str:
    """Get the title for a given level (uses the highest matching threshold)."""
    title = "Maths Newbie"
    for threshold, t in sorted(LEVEL_TITLES.items()):
        if level >= threshold:
            title = t
    return title
