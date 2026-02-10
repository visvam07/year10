"""Seed loader: loads curriculum, questions, and badges from YAML into the database."""

import asyncio
import logging
from pathlib import Path

import yaml
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.security import hash_password
from app.database import async_session
from app.models.curriculum import Domain, Subtopic, Topic, YearGroup
from app.models.gamification import BadgeDefinition
from app.models.question import QuestionTemplate
from app.models.user import User

logger = logging.getLogger(__name__)
SEED_DIR = Path(__file__).parent


async def seed_all():
    """Run all seed operations."""
    async with async_session() as db:
        await seed_admin(db)
        year_group_map = await seed_curriculum(db)
        subtopic_map = await build_subtopic_map(db)
        await seed_questions(db, subtopic_map)
        await seed_badges(db)
        logger.info("Seeding complete.")


async def seed_admin(db: AsyncSession):
    """Create the default admin account if it doesn't exist."""
    result = await db.execute(select(User).where(User.username == settings.admin_username))
    if result.scalar_one_or_none():
        logger.info("Admin user already exists, skipping.")
        return

    admin = User(
        username=settings.admin_username,
        display_name="Admin",
        password_hash=hash_password(settings.admin_password),
        role="admin",
        tier="higher",
    )
    db.add(admin)
    await db.commit()
    logger.info("Created admin user: %s", settings.admin_username)


async def seed_curriculum(db: AsyncSession) -> dict[str, YearGroup]:
    """Seed year groups, domains, topics, and subtopics from curriculum.yaml."""
    data = yaml.safe_load((SEED_DIR / "curriculum.yaml").read_text(encoding="utf-8"))

    year_group_map = {}
    for yg_data in data.get("year_groups", []):
        result = await db.execute(
            select(YearGroup).where(YearGroup.slug == yg_data["slug"])
        )
        yg = result.scalar_one_or_none()
        if not yg:
            yg = YearGroup(
                name=yg_data["name"],
                slug=yg_data["slug"],
                key_stage=yg_data["key_stage"],
                sort_order=yg_data.get("sort_order", 0),
            )
            db.add(yg)
            await db.flush()
            logger.info("Created year group: %s", yg.name)
        year_group_map[yg.slug] = yg

    for domain_data in data.get("domains", []):
        yg = year_group_map[domain_data["year_group"]]

        result = await db.execute(
            select(Domain).where(Domain.slug == domain_data["slug"], Domain.year_group_id == yg.id)
        )
        domain = result.scalar_one_or_none()
        if not domain:
            domain = Domain(
                year_group_id=yg.id,
                name=domain_data["name"],
                slug=domain_data["slug"],
                description=domain_data.get("description"),
                icon=domain_data.get("icon"),
                color=domain_data.get("color"),
                sort_order=domain_data.get("sort_order", 0),
            )
            db.add(domain)
            await db.flush()
            logger.info("Created domain: %s", domain.name)

        for topic_data in domain_data.get("topics", []):
            result = await db.execute(
                select(Topic).where(Topic.slug == topic_data["slug"], Topic.domain_id == domain.id)
            )
            topic = result.scalar_one_or_none()
            if not topic:
                topic = Topic(
                    domain_id=domain.id,
                    name=topic_data["name"],
                    slug=topic_data["slug"],
                    description=topic_data.get("description"),
                    tier=topic_data.get("tier", "both"),
                    sort_order=topic_data.get("sort_order", 0),
                    icon=topic_data.get("icon"),
                )
                db.add(topic)
                await db.flush()
                logger.info("  Created topic: %s", topic.name)

            for sub_data in topic_data.get("subtopics", []):
                result = await db.execute(
                    select(Subtopic).where(
                        Subtopic.slug == sub_data["slug"], Subtopic.topic_id == topic.id
                    )
                )
                sub = result.scalar_one_or_none()
                if not sub:
                    sub = Subtopic(
                        topic_id=topic.id,
                        name=sub_data["name"],
                        slug=sub_data["slug"],
                        description=sub_data.get("description"),
                        tier=sub_data.get("tier", "both"),
                        sort_order=sub_data.get("sort_order", 0),
                    )
                    db.add(sub)
                    logger.info("    Created subtopic: %s", sub.name)

    await db.commit()
    return year_group_map


async def build_subtopic_map(db: AsyncSession) -> dict[str, Subtopic]:
    """Build a slug -> Subtopic lookup map."""
    result = await db.execute(select(Subtopic))
    return {sub.slug: sub for sub in result.scalars().all()}


async def seed_questions(db: AsyncSession, subtopic_map: dict[str, Subtopic]):
    """Seed question templates from YAML files."""
    questions_dir = SEED_DIR / "questions"
    if not questions_dir.exists():
        logger.warning("No questions directory found at %s", questions_dir)
        return

    count = 0
    for yaml_file in questions_dir.rglob("*.yaml"):
        data = yaml.safe_load(yaml_file.read_text(encoding="utf-8"))
        templates = data.get("templates", [])

        for tpl_data in templates:
            template_id = tpl_data["id"]
            subtopic_slug = tpl_data.get("subtopic")

            if subtopic_slug not in subtopic_map:
                logger.warning(
                    "Subtopic '%s' not found for question '%s', skipping.",
                    subtopic_slug,
                    template_id,
                )
                continue

            # Check if already exists (by checking subtopic + prompt template uniqueness)
            existing = await db.execute(
                select(QuestionTemplate).where(
                    QuestionTemplate.subtopic_id == subtopic_map[subtopic_slug].id,
                    QuestionTemplate.prompt_template == tpl_data["prompt_template"],
                )
            )
            if existing.scalar_one_or_none():
                continue

            qt = QuestionTemplate(
                subtopic_id=subtopic_map[subtopic_slug].id,
                question_type=tpl_data["question_type"],
                difficulty=tpl_data["difficulty"],
                tier=tpl_data.get("tier", "both"),
                prompt_template=tpl_data["prompt_template"],
                param_schema=tpl_data.get("param_schema", {}),
                answer_formula=tpl_data.get("answer_formula"),
                answer_format=tpl_data.get("answer_format", "string"),
                distractor_config=tpl_data.get("distractor_config"),
                solution_template=tpl_data.get("solution_template"),
                hint_template=tpl_data.get("hint_template"),
                tags=tpl_data.get("tags", []),
            )
            db.add(qt)
            count += 1

    await db.commit()
    logger.info("Seeded %d question templates.", count)


async def seed_badges(db: AsyncSession):
    """Seed badge definitions from badges.yaml."""
    badges_file = SEED_DIR / "badges.yaml"
    if not badges_file.exists():
        logger.warning("No badges.yaml found.")
        return

    data = yaml.safe_load(badges_file.read_text(encoding="utf-8"))
    count = 0

    for badge_data in data.get("badges", []):
        result = await db.execute(
            select(BadgeDefinition).where(BadgeDefinition.code == badge_data["code"])
        )
        if result.scalar_one_or_none():
            continue

        badge = BadgeDefinition(
            code=badge_data["code"],
            name=badge_data["name"],
            description=badge_data["description"],
            icon=badge_data["icon"],
            category=badge_data["category"],
            criteria=badge_data["criteria"],
            xp_reward=badge_data.get("xp_reward", 0),
            sort_order=badge_data.get("sort_order", 0),
        )
        db.add(badge)
        count += 1

    await db.commit()
    logger.info("Seeded %d badge definitions.", count)


async def main():
    logging.basicConfig(level=logging.INFO)
    await seed_all()


if __name__ == "__main__":
    asyncio.run(main())
