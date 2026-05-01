import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Test, TestAttempt
from app.db.session import get_db
from app.services.test_service import evaluate_and_save, generate_test

router = APIRouter(prefix="/api/ai/test", tags=["test"])


# ─── Schemas ─────────────────────────────────────────────────────────────────

class GenerateRequest(BaseModel):
    topic_id: uuid.UUID | None = None
    subject: str
    topic: str
    level: Literal["beginner", "intermediate", "advanced"] = "intermediate"
    question_count: int = Field(default=5, ge=1, le=20)
    question_types: list[Literal["single_choice", "multi_choice", "fill_blank", "open_ended"]] = ["single_choice"]
    language: Literal["uz", "ru", "en"] = "uz"


class GenerateResponse(BaseModel):
    test_id: uuid.UUID
    test_title: str
    level: str
    question_count: int


class SubmitRequest(BaseModel):
    user_id: uuid.UUID
    answers: dict[str, object]  # {"1": "B", "2": ["A","C"], "3": "javob"}


class QuestionResult(BaseModel):
    question_id: int
    question: str
    user_answer: object
    correct_answer: object
    is_correct: bool
    score: float
    max_score: float
    explanation: str
    ai_feedback: dict | None


class SubmitResponse(BaseModel):
    attempt_id: uuid.UUID
    total_score: float
    max_score: float
    percentage: float
    grade: str
    ai_summary: str
    questions: list[QuestionResult]


class AttemptResult(BaseModel):
    attempt_id: uuid.UUID
    test_id: uuid.UUID
    total_score: float
    percentage: float
    grade: str
    ai_summary: str
    questions: list[QuestionResult]


# ─── Endpoints ───────────────────────────────────────────────────────────────

@router.post("/generate", response_model=GenerateResponse, summary="AI orqali test yaratish")
async def create_test(
    body: GenerateRequest,
    db: AsyncSession = Depends(get_db),
):
    test = await generate_test(
        db=db,
        topic_id=body.topic_id,
        subject=body.subject,
        topic=body.topic,
        level=body.level,
        question_count=body.question_count,
        question_types=body.question_types,
        language=body.language,
    )
    questions = test.questions.get("questions", [])
    return GenerateResponse(
        test_id=test.id,
        test_title=test.questions.get("test_title", body.topic),
        level=test.level,
        question_count=len(questions),
    )


@router.get("/{test_id}", summary="Testni olish (savollar bilan)")
async def get_test(
    test_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Test).where(Test.id == test_id))
    test = result.scalar_one_or_none()
    if test is None:
        raise HTTPException(status_code=404, detail="Test topilmadi")

    questions = test.questions.get("questions", [])
    # to'g'ri javoblarni yashirish (foydalanuvchiga ko'rsatilmaydi)
    safe_questions = []
    for q in questions:
        sq = {k: v for k, v in q.items() if k not in ("correct_answer", "acceptable_variants", "ideal_answer", "explanation")}
        safe_questions.append(sq)

    return {
        "test_id": test.id,
        "test_title": test.questions.get("test_title"),
        "topic": test.questions.get("topic"),
        "level": test.level,
        "questions": safe_questions,
    }


@router.post("/{test_id}/submit", response_model=SubmitResponse, summary="Javoblarni yuborish va baholash")
async def submit_test(
    test_id: uuid.UUID,
    body: SubmitRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Test).where(Test.id == test_id))
    test = result.scalar_one_or_none()
    if test is None:
        raise HTTPException(status_code=404, detail="Test topilmadi")

    attempt = await evaluate_and_save(
        db=db,
        test=test,
        user_id=body.user_id,
        answers=body.answers,
    )

    ev = attempt.ai_evaluation
    return SubmitResponse(
        attempt_id=attempt.id,
        total_score=ev["total_score"],
        max_score=ev["max_score"],
        percentage=ev["percentage"],
        grade=ev["grade"],
        ai_summary=ev["ai_summary"],
        questions=[QuestionResult(**q) for q in ev["questions"]],
    )


@router.get("/attempt/{attempt_id}/result", response_model=AttemptResult, summary="Natijani olish")
async def get_result(
    attempt_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(TestAttempt).where(TestAttempt.id == attempt_id))
    attempt = result.scalar_one_or_none()
    if attempt is None:
        raise HTTPException(status_code=404, detail="Natija topilmadi")

    ev = attempt.ai_evaluation
    return AttemptResult(
        attempt_id=attempt.id,
        test_id=attempt.test_id,
        total_score=ev["total_score"],
        percentage=ev["percentage"],
        grade=ev["grade"],
        ai_summary=ev["ai_summary"],
        questions=[QuestionResult(**q) for q in ev["questions"]],
    )
