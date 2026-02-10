import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user
from app.core.constants import (
    HINT_PENALTY_MULTIPLIER,
    PERFECT_QUIZ_BONUS,
    QUIZ_COMPLETION_BONUS,
    SOLUTION_VIEWED_MULTIPLIER,
    SPEED_BONUS_THRESHOLD_SECONDS,
    SPEED_BONUS_XP,
    STREAK_BONUS,
    XP_PER_CORRECT,
    level_for_xp,
)
from app.core.exceptions import BadRequestError, NotFoundError
from app.database import get_db
from app.models.gamification import XPLedger
from app.models.progress import QuestionResponse, QuizSession
from app.models.user import User
from app.schemas.question import (
    AnswerRequest,
    AnswerResponse,
    QuizCompleteResponse,
    QuizStartRequest,
    QuizStartResponse,
)
from app.services.question_engine import QuestionEngine

router = APIRouter(prefix="/quiz", tags=["quiz"])

question_engine = QuestionEngine()


@router.post("/start", response_model=QuizStartResponse)
async def start_quiz(
    body: QuizStartRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    questions = await question_engine.generate_quiz(
        db=db,
        user_tier=current_user.tier,
        topic_id=body.topic_id,
        subtopic_id=body.subtopic_id,
        num_questions=body.num_questions,
        target_difficulty=body.difficulty,
    )

    if not questions:
        raise BadRequestError("No questions available for the selected topic and tier")

    session = QuizSession(
        user_id=current_user.id,
        topic_id=body.topic_id,
        subtopic_id=body.subtopic_id,
        quiz_type=body.quiz_type,
        difficulty=body.difficulty,
        total_questions=len(questions),
    )
    db.add(session)
    await db.flush()

    question_outs = []
    for i, q in enumerate(questions):
        response = QuestionResponse(
            quiz_session_id=session.id,
            question_template_id=q.template_id,
            question_number=i + 1,
            generated_params=q.params,
            rendered_prompt=q.rendered_prompt,
            correct_answer=q.correct_answer,
            options=q.options,
        )
        db.add(response)

        question_outs.append({
            "question_number": i + 1,
            "rendered_prompt": q.rendered_prompt,
            "question_type": q.question_type,
            "difficulty": q.difficulty,
            "options": q.options,
        })

    await db.commit()

    topic_name = None
    if body.topic_id:
        from app.models.curriculum import Topic

        topic_result = await db.execute(select(Topic).where(Topic.id == body.topic_id))
        topic = topic_result.scalar_one_or_none()
        if topic:
            topic_name = topic.name

    return QuizStartResponse(
        session_id=session.id,
        questions=question_outs,
        topic_name=topic_name,
    )


@router.post("/{session_id}/answer", response_model=AnswerResponse)
async def submit_answer(
    session_id: uuid.UUID,
    body: AnswerRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session_result = await db.execute(
        select(QuizSession).where(
            QuizSession.id == session_id,
            QuizSession.user_id == current_user.id,
            QuizSession.status == "in_progress",
        )
    )
    session = session_result.scalar_one_or_none()
    if not session:
        raise NotFoundError("Quiz session not found or already completed")

    response_result = await db.execute(
        select(QuestionResponse).where(
            QuestionResponse.quiz_session_id == session_id,
            QuestionResponse.question_number == body.question_number,
        )
    )
    qr = response_result.scalar_one_or_none()
    if not qr:
        raise NotFoundError("Question not found")

    if qr.student_answer is not None:
        raise BadRequestError("Question already answered")

    is_correct = question_engine.check_answer(
        student_answer=body.answer,
        correct_answer=qr.correct_answer,
        question_type=qr.question_template.question_type if qr.question_template else "string",
    )

    qr.student_answer = body.answer
    qr.is_correct = is_correct
    qr.time_seconds = body.time_seconds
    qr.hint_used = body.hint_used
    qr.answered_at = datetime.now(timezone.utc)

    if is_correct:
        session.correct_count += 1

    # Calculate XP
    xp = 0
    streak_count = 0
    streak_bonus = 0

    if is_correct:
        difficulty = qr.question_template.difficulty if qr.question_template else 1
        base_xp = XP_PER_CORRECT.get(difficulty, 10)

        if body.hint_used:
            base_xp = int(base_xp * HINT_PENALTY_MULTIPLIER)

        xp = base_xp

        # Speed bonus
        if body.time_seconds and body.time_seconds <= SPEED_BONUS_THRESHOLD_SECONDS:
            xp += SPEED_BONUS_XP

        # Calculate streak within quiz
        answered = await db.execute(
            select(QuestionResponse)
            .where(
                QuestionResponse.quiz_session_id == session_id,
                QuestionResponse.is_correct.is_(True),
                QuestionResponse.question_number <= body.question_number,
            )
            .order_by(QuestionResponse.question_number.desc())
        )
        correct_responses = answered.scalars().all()

        # Count consecutive correct from current question backwards
        streak_count = 0
        for i, r in enumerate(correct_responses):
            if r.question_number == body.question_number - i:
                streak_count += 1
            else:
                break

        streak_bonus = STREAK_BONUS.get(streak_count, 0)
        xp += streak_bonus

        # Record XP
        if xp > 0:
            ledger = XPLedger(
                user_id=current_user.id,
                amount=xp,
                reason="quiz_correct",
                reference_id=session.id,
            )
            db.add(ledger)
            current_user.total_xp += xp
            session.xp_earned += xp

    await db.commit()

    # Get worked solution
    solution = None
    if qr.question_template and qr.question_template.solution_template:
        solution = question_engine.render_template(
            qr.question_template.solution_template, qr.generated_params
        )

    return AnswerResponse(
        is_correct=is_correct,
        correct_answer=qr.correct_answer,
        xp_earned=xp,
        solution=solution,
        streak_count=streak_count,
        streak_bonus=streak_bonus,
    )


@router.post("/{session_id}/complete", response_model=QuizCompleteResponse)
async def complete_quiz(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session_result = await db.execute(
        select(QuizSession).where(
            QuizSession.id == session_id,
            QuizSession.user_id == current_user.id,
            QuizSession.status == "in_progress",
        )
    )
    session = session_result.scalar_one_or_none()
    if not session:
        raise NotFoundError("Quiz session not found or already completed")

    session.status = "completed"
    session.completed_at = datetime.now(timezone.utc)

    # Completion bonus
    completion_xp = QUIZ_COMPLETION_BONUS
    ledger = XPLedger(
        user_id=current_user.id,
        amount=completion_xp,
        reason="quiz_complete",
        reference_id=session.id,
    )
    db.add(ledger)
    session.xp_earned += completion_xp
    current_user.total_xp += completion_xp

    # Perfect quiz bonus
    if session.correct_count == session.total_questions and session.total_questions >= 5:
        perfect_xp = PERFECT_QUIZ_BONUS
        ledger2 = XPLedger(
            user_id=current_user.id,
            amount=perfect_xp,
            reason="perfect_quiz",
            reference_id=session.id,
        )
        db.add(ledger2)
        session.xp_earned += perfect_xp
        current_user.total_xp += perfect_xp

    # Update level
    old_level = current_user.level
    new_level = level_for_xp(current_user.total_xp)
    level_up = new_level > old_level
    if level_up:
        current_user.level = new_level

    await db.commit()

    percentage = (session.correct_count / session.total_questions * 100) if session.total_questions > 0 else 0

    return QuizCompleteResponse(
        score=session.correct_count,
        total=session.total_questions,
        percentage=round(percentage, 1),
        xp_earned=session.xp_earned,
        new_level=new_level if level_up else None,
        level_up=level_up,
        badges_earned=[],
        streak_update=None,
    )
