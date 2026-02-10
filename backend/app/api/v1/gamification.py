from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user
from app.core.constants import get_level_title, xp_for_level
from app.database import get_db
from app.models.gamification import BadgeDefinition, UserBadge, UserStreak, XPLedger
from app.models.user import User
from app.schemas.gamification import (
    BadgeResponse,
    GamificationProfile,
    LeaderboardEntry,
    LeaderboardResponse,
    XPTransaction,
)

router = APIRouter(prefix="/gamification", tags=["gamification"])


@router.get("/profile", response_model=GamificationProfile)
async def get_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    streak_result = await db.execute(
        select(UserStreak).where(UserStreak.user_id == current_user.id)
    )
    streak = streak_result.scalar_one_or_none()

    current_level_xp = xp_for_level(current_user.level)
    next_level_xp = xp_for_level(current_user.level + 1)

    return GamificationProfile(
        total_xp=current_user.total_xp,
        level=current_user.level,
        level_title=get_level_title(current_user.level),
        xp_for_current_level=current_level_xp,
        xp_for_next_level=next_level_xp,
        xp_progress=current_user.total_xp - current_level_xp,
        current_streak=streak.current_streak if streak else 0,
        best_streak=streak.best_streak if streak else 0,
    )


@router.get("/badges", response_model=list[BadgeResponse])
async def get_badges(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    badges_result = await db.execute(
        select(BadgeDefinition).where(BadgeDefinition.is_active.is_(True)).order_by(
            BadgeDefinition.sort_order
        )
    )
    all_badges = badges_result.scalars().all()

    earned_result = await db.execute(
        select(UserBadge).where(UserBadge.user_id == current_user.id)
    )
    earned = {ub.badge_id: ub.earned_at for ub in earned_result.scalars().all()}

    return [
        BadgeResponse(
            id=b.id,
            code=b.code,
            name=b.name,
            description=b.description,
            icon=b.icon,
            category=b.category,
            xp_reward=b.xp_reward,
            earned=b.id in earned,
            earned_at=earned.get(b.id),
        )
        for b in all_badges
    ]


@router.get("/leaderboard", response_model=LeaderboardResponse)
async def get_leaderboard(
    period: str = Query("all_time", pattern="^(weekly|monthly|all_time)$"),
    limit: int = Query(20, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # All-time leaderboard from cached total_xp
    query = (
        select(User)
        .where(User.role == "student", User.is_active.is_(True))
        .order_by(User.total_xp.desc())
        .limit(limit)
    )
    result = await db.execute(query)
    students = result.scalars().all()

    entries = [
        LeaderboardEntry(
            rank=i + 1,
            user_id=s.id,
            display_name=s.display_name,
            total_xp=s.total_xp,
            level=s.level,
            avatar_url=s.avatar_url,
        )
        for i, s in enumerate(students)
    ]

    # Find current user's rank
    user_rank = None
    user_entry = None
    for entry in entries:
        if entry.user_id == current_user.id:
            user_rank = entry.rank
            user_entry = entry
            break

    if user_rank is None and current_user.role == "student":
        count_result = await db.execute(
            select(func.count())
            .select_from(User)
            .where(
                User.role == "student",
                User.is_active.is_(True),
                User.total_xp > current_user.total_xp,
            )
        )
        rank = count_result.scalar() + 1
        user_rank = rank
        user_entry = LeaderboardEntry(
            rank=rank,
            user_id=current_user.id,
            display_name=current_user.display_name,
            total_xp=current_user.total_xp,
            level=current_user.level,
            avatar_url=current_user.avatar_url,
        )

    return LeaderboardResponse(
        period=period,
        entries=entries,
        user_rank=user_rank,
        user_entry=user_entry,
    )


@router.get("/xp-history", response_model=list[XPTransaction])
async def get_xp_history(
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(XPLedger)
        .where(XPLedger.user_id == current_user.id)
        .order_by(XPLedger.created_at.desc())
        .limit(limit)
    )
    return result.scalars().all()
