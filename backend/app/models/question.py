import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, SmallInteger, String, Text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class QuestionTemplate(Base):
    __tablename__ = "question_templates"
    __table_args__ = (
        Index("idx_qt_subtopic_difficulty", "subtopic_id", "difficulty", "tier"),
        Index("idx_qt_type", "question_type"),
    )

    subtopic_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("subtopics.id"), nullable=False
    )
    question_type: Mapped[str] = mapped_column(String(30), nullable=False)
    difficulty: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    tier: Mapped[str] = mapped_column(String(20), nullable=False, default="both")
    prompt_template: Mapped[str] = mapped_column(Text, nullable=False)
    param_schema: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    answer_formula: Mapped[str | None] = mapped_column(Text, nullable=True)
    answer_format: Mapped[str] = mapped_column(String(30), nullable=False, default="string")
    distractor_config: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    solution_template: Mapped[str | None] = mapped_column(Text, nullable=True)
    hint_template: Mapped[str | None] = mapped_column(Text, nullable=True)
    tags: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    subtopic = relationship("Subtopic", lazy="selectin")
