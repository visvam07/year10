from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.v1.deps import get_current_user
from app.database import get_db
from app.models.curriculum import Domain, Topic
from app.models.user import User
from app.schemas.curriculum import DomainResponse

router = APIRouter(prefix="/curriculum", tags=["curriculum"])


@router.get("/domains", response_model=list[DomainResponse])
async def list_domains(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(Domain)
        .options(selectinload(Domain.topics).selectinload(Topic.subtopics))
        .order_by(Domain.sort_order)
    )

    if current_user.year_group_id:
        query = query.where(Domain.year_group_id == current_user.year_group_id)

    result = await db.execute(query)
    domains = result.scalars().unique().all()

    # Filter topics by user tier
    filtered = []
    for domain in domains:
        topics = [
            t
            for t in domain.topics
            if t.tier == "both" or t.tier == current_user.tier
        ]
        domain_dict = {
            "id": domain.id,
            "name": domain.name,
            "slug": domain.slug,
            "description": domain.description,
            "icon": domain.icon,
            "color": domain.color,
            "sort_order": domain.sort_order,
            "topics": sorted(topics, key=lambda t: t.sort_order),
        }
        filtered.append(domain_dict)

    return filtered
