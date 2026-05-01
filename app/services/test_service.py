import time
import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Test, TestAttempt
from app.llm import chat_complete, structured_output
from app.llm.base import Message
from app.logger import get_logger
from app.prompts.test_gen import (
    FILL_BLANK_EVAL_PROMPT,
    OPEN_ENDED_EVAL_PROMPT,
    SUMMARY_PROMPT,
    build_test_gen_prompt,
)

log = get_logger("edubot.test")


# ─── Pydantic validation schemas ────────────────────────────────────────────

class _SingleChoice(BaseModel):
    id: int
    type: str
    question: str
    options: list[str]
    correct_answer: str
    explanation: str = ""


class _MultiChoice(BaseModel):
    id: int
    type: str
    question: str
    options: list[str]
    correct_answer: list[str]
    explanation: str = ""


class _FillBlank(BaseModel):
    id: int
    type: str
    question: str
    correct_answer: str
    acceptable_variants: list[str] = []
    explanation: str = ""


class _OpenEnded(BaseModel):
    id: int
    type: str
    question: str
    ideal_answer: str
    evaluation_criteria: list[str] = []
    max_score: int = 10
    explanation: str = ""


class _TestSchema(BaseModel):
    test_title: str
    topic: str
    level: str
    questions: list[dict]


def _validate_test(data: dict) -> dict:
    test = _TestSchema(**data)
    validated_qs = []
    for q in test.questions:
        t = q.get("type")
        if t == "single_choice":
            validated_qs.append(_SingleChoice(**q).model_dump())
        elif t == "multi_choice":
            validated_qs.append(_MultiChoice(**q).model_dump())
        elif t == "fill_blank":
            validated_qs.append(_FillBlank(**q).model_dump())
        elif t == "open_ended":
            validated_qs.append(_OpenEnded(**q).model_dump())
        else:
            raise ValueError(f"Noma'lum savol turi: {t}")
    result = test.model_dump()
    result["questions"] = validated_qs
    return result


# ─── Test generatsiya ────────────────────────────────────────────────────────

async def generate_test(
    db: AsyncSession,
    topic_id: uuid.UUID | None,
    subject: str,
    topic: str,
    level: str,
    question_count: int,
    question_types: list[str],
    language: str,
) -> Test:
    prompt = build_test_gen_prompt(subject, topic, level, question_count, question_types, language)

    log.info(">>> test: %s / %s [%s] %d savol", subject, topic, level, question_count)
    t0 = time.perf_counter()
    last_err: Exception | None = None
    for attempt in range(3):
        try:
            t_llm = time.perf_counter()
            data, _ = await structured_output(
                [Message(role="user", content=prompt)],
                timeout=120,
            )
            validated = _validate_test(data)
            log.info(
                "<<< test tayyor: %d savol | LLM: %.2fs | jami: %.2fs",
                len(validated["questions"]),
                time.perf_counter() - t_llm,
                time.perf_counter() - t0,
            )
            break
        except (ValidationError, ValueError, KeyError, Exception) as e:
            last_err = e
            log.warning("    urinish %d/3 xato: %s", attempt + 1, e)
            if attempt == 2:
                raise RuntimeError(f"Test generatsiya muvaffaqiyatsiz (3 urinish): {last_err}") from last_err

    test = Test(
        topic_id=topic_id or uuid.UUID("00000000-0000-0000-0000-000000000000"),
        level=level,
        questions=validated,
        generated_by="ai",
    )
    db.add(test)
    await db.commit()
    await db.refresh(test)
    return test


# ─── Baholash ────────────────────────────────────────────────────────────────

async def _eval_fill_blank(user_answer: str, question: dict) -> dict:
    variants = [v.lower().strip() for v in question.get("acceptable_variants", [])]
    variants.append(question["correct_answer"].lower().strip())
    if (user_answer or "").lower().strip() in variants:
        return {"score": 1.0, "is_correct": True, "reason": "To'g'ri"}

    prompt = FILL_BLANK_EVAL_PROMPT.format(
        user_answer=user_answer or "",
        correct_answer=question["correct_answer"],
    )
    data, _ = await structured_output([Message(role="user", content=prompt)])
    return data


async def _eval_open_ended(user_answer: str, question: dict) -> dict:
    prompt = OPEN_ENDED_EVAL_PROMPT.format(
        question=question["question"],
        ideal_answer=question["ideal_answer"],
        criteria=", ".join(question.get("evaluation_criteria", [])),
        user_answer=user_answer or "",
    )
    data, _ = await structured_output([Message(role="user", content=prompt)])
    return data


async def _generate_summary(question_results: list[dict]) -> str:
    try:
        lines = []
        for r in question_results:
            status = "to'g'ri" if r["is_correct"] else "noto'g'ri"
            lines.append(f"- Savol {r['question_id']}: {status} ({r['score']}/{r['max_score']})")
        results_text = "\n".join(lines)
        resp = await chat_complete([Message(role="user", content=SUMMARY_PROMPT.format(results_text=results_text))])
        return resp.content
    except Exception:
        correct = sum(1 for r in question_results if r["is_correct"])
        total = len(question_results)
        return f"{total} savoldan {correct} tasiga to'g'ri javob berdingiz. Davom eting!"


async def evaluate_and_save(
    db: AsyncSession,
    test: Test,
    user_id: uuid.UUID,
    answers: dict[str, object],
) -> TestAttempt:
    questions = test.questions.get("questions", [])
    results = []
    total_score = 0.0
    max_total = 0.0

    for q in questions:
        qid = str(q["id"])
        user_ans = answers.get(qid)
        qtype = q["type"]
        ai_feedback = None

        if qtype == "single_choice":
            is_correct = user_ans == q["correct_answer"]
            score, max_score = (1.0 if is_correct else 0.0), 1.0

        elif qtype == "multi_choice":
            user_set = set(user_ans) if isinstance(user_ans, list) else set()
            correct_set = set(q["correct_answer"])
            if not correct_set:
                score, max_score = 0.0, 1.0
                is_correct = False
            else:
                intersection = len(user_set & correct_set)
                union = len(user_set | correct_set)
                score = round(intersection / union, 2) if union else 0.0
                max_score = 1.0
                is_correct = score == 1.0

        elif qtype == "fill_blank":
            ai_feedback = await _eval_fill_blank(str(user_ans or ""), q)
            score = float(ai_feedback.get("score", 0))
            max_score = 1.0
            is_correct = bool(ai_feedback.get("is_correct", False))

        elif qtype == "open_ended":
            ai_feedback = await _eval_open_ended(str(user_ans or ""), q)
            score = float(ai_feedback.get("total_score", 0))
            max_score = float(q.get("max_score", 10))
            is_correct = score >= max_score * 0.6

        else:
            score, max_score, is_correct = 0.0, 1.0, False

        total_score += score
        max_total += max_score
        results.append({
            "question_id": q["id"],
            "question": q["question"],
            "user_answer": user_ans,
            "correct_answer": q.get("correct_answer"),
            "is_correct": is_correct,
            "score": score,
            "max_score": max_score,
            "explanation": q.get("explanation", ""),
            "ai_feedback": ai_feedback,
        })

    percentage = round(total_score / max_total * 100, 1) if max_total else 0.0
    log.info(
        "<<< baholash: %.1f/%.1f ball  %.1f%%  (%d savol)",
        total_score, max_total, percentage, len(questions),
    )

    if percentage >= 90:
        grade = "a'lo"
    elif percentage >= 75:
        grade = "yaxshi"
    elif percentage >= 60:
        grade = "qoniqarli"
    else:
        grade = "qoniqarsiz"

    ai_summary = await _generate_summary(results)

    evaluation = {
        "total_score": round(total_score, 2),
        "max_score": max_total,
        "percentage": percentage,
        "grade": grade,
        "questions": results,
        "ai_summary": ai_summary,
    }

    attempt = TestAttempt(
        user_id=user_id,
        test_id=test.id,
        answers=answers,
        ai_evaluation=evaluation,
        total_score=round(total_score, 2),
        percentage=percentage,
        started_at=datetime.now(timezone.utc),
        finished_at=datetime.now(timezone.utc),
    )
    db.add(attempt)
    await db.commit()
    await db.refresh(attempt)
    return attempt
