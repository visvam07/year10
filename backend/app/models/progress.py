import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class QuizSession(Base):
    __tablename__ = "quiz_sessions"
    __table_args__ = (
        Index("idx_quiz_user_status", "user_id", "status"),
        Index("idx_quiz_user_date", "user_id", "completed_at"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), nullable=False)
    topic_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("topics.id"), nullable=True
    )
    subtopic_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("subtopics.id"), nullable=True
    )
    quiz_type: Mapped[str] = mapped_column(String(30), nullable=False, default="practice")
    difficulty: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    total_questions: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    correct_count: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0)
    xp_earned: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    time_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="in_progress")

    user = relationship("User", lazy="selectin")
    topic = relationship("Topic", lazy="selectin")
    responses = relationship(
        "QuestionResponse", back_populates="quiz_session", lazy="selectin"
    )


class QuestionResponse(Base):
    __tablename__ = "question_responses"
    __table_args__ = (UniqueConstraint("quiz_session_id", "question_number"),)

    quiz_session_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("quiz_sessions.id", ondelete="CASCADE"), nullable=False
    )
    question_template_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("question_templates.id"), nullable=False
    )
    question_number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    generated_params: Mapped[dict] = mapped_column(JSONB, nullable=False)
    rendered_prompt: Mapped[str] = mapped_column(Text, nullable=False)
    correct_answer: Mapped[str] = mapped_column(Text, nullable=False)
    options: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    student_answer: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_correct: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    time_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    hint_used: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    solution_viewed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    answered_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    quiz_session = relationship("QuizSession", back_populates="responses")
    question_template = relationship("QuestionTemplate", lazy="selectin")


class TopicMastery(Base):
    __tablename__ = "topic_mastery"
    __table_args__ = (
        UniqueConstraint("user_id", "subtopic_id"),
        Index("idx_mastery_user", "user_id"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), nullable=False)
    subtopic_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("subtopics.id"), nullable=False
    )
    total_attempted: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_correct: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    current_streak: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    best_streak: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    mastery_level: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0)
    mastery_pct: Mapped[float] = mapped_column(Numeric(5, 2), nullable=False, default=0)
    last_practiced: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
