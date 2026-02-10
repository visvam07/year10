import uuid

from pydantic import BaseModel


class QuizStartRequest(BaseModel):
    topic_id: uuid.UUID | None = None
    subtopic_id: uuid.UUID | None = None
    quiz_type: str = "practice"
    num_questions: int = 10
    difficulty: int | None = None


class QuestionOut(BaseModel):
    question_number: int
    rendered_prompt: str
    question_type: str
    difficulty: int
    options: list[dict] | None = None  # For MCQ: [{"id": "A", "text": "..."}]


class QuizStartResponse(BaseModel):
    session_id: uuid.UUID
    questions: list[QuestionOut]
    topic_name: str | None = None


class AnswerRequest(BaseModel):
    question_number: int
    answer: str
    time_seconds: int | None = None
    hint_used: bool = False


class AnswerResponse(BaseModel):
    is_correct: bool
    correct_answer: str
    xp_earned: int
    solution: str | None = None
    streak_count: int = 0
    streak_bonus: int = 0


class QuizCompleteResponse(BaseModel):
    score: int
    total: int
    percentage: float
    xp_earned: int
    new_level: int | None = None
    level_up: bool = False
    badges_earned: list[dict] = []
    streak_update: dict | None = None
