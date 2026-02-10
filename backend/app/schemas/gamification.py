import uuid
from datetime import datetime

from pydantic import BaseModel


class GamificationProfile(BaseModel):
    total_xp: int
    level: int
    level_title: str
    xp_for_current_level: int
    xp_for_next_level: int
    xp_progress: int
    current_streak: int
    best_streak: int


class BadgeResponse(BaseModel):
    id: uuid.UUID
    code: str
    name: str
    description: str
    icon: str
    category: str
    xp_reward: int
    earned: bool = False
    earned_at: datetime | None = None

    model_config = {"from_attributes": True}


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: uuid.UUID
    display_name: str
    total_xp: int
    level: int
    avatar_url: str | None = None


class LeaderboardResponse(BaseModel):
    period: str
    entries: list[LeaderboardEntry]
    user_rank: int | None = None
    user_entry: LeaderboardEntry | None = None


class XPTransaction(BaseModel):
    amount: int
    reason: str
    created_at: datetime

    model_config = {"from_attributes": True}
