import time
import uuid
from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import LLMLog
from app.db.models import Message as DBMessage
from app.db.session import AsyncSessionLocal
from app.llm import chat_stream
from app.llm.base import LLMResponse
from app.logger import get_logger
from app.prompts.teacher import build_teacher_prompt
from app.rag.pipeline import retrieve
from app.services.context_manager import build_context

log = get_logger("edubot.chat")


async def _save_message(
    db: AsyncSession,
    chat_id: uuid.UUID,
    role: str,
    content: str,
    llm_resp: LLMResponse | None = None,
) -> DBMessage:
    msg = DBMessage(
        chat_id=chat_id,
        role=role,
        content=content,
        tokens_input=llm_resp.tokens_input if llm_resp else None,
        tokens_output=llm_resp.tokens_output if llm_resp else None,
        model=llm_resp.model if llm_resp else None,
        cost_usd=llm_resp.cost_usd if llm_resp else None,
    )
    db.add(msg)
    await db.commit()
    return msg


async def _log_llm(
    db: AsyncSession,
    user_id: uuid.UUID | None,
    request_type: str,
    llm_resp: LLMResponse,
    duration_ms: int,
) -> None:
    db.add(LLMLog(
        user_id=user_id,
        request_type=request_type,
        model=llm_resp.model,
        tokens_input=llm_resp.tokens_input,
        tokens_output=llm_resp.tokens_output,
        cost_usd=llm_resp.cost_usd,
        duration_ms=duration_ms,
    ))
    await db.commit()


async def stream_teacher_response(
    db: AsyncSession,
    chat_id: uuid.UUID,
    user_id: uuid.UUID,
    user_content: str,
    topic_id: uuid.UUID | None,
    subject: str,
    topic: str,
    level: str,
    language: str,
) -> AsyncIterator[str]:
    t0 = time.perf_counter()
    log.info(">>> xabar: %r", user_content[:80])

    # 1. Foydalanuvchi xabarini saqlash
    await _save_message(db, chat_id, "user", user_content)

    # 2. RAG
    context_chunks: list[str] = []
    if topic_id:
        t_rag = time.perf_counter()
        context_chunks = await retrieve(db, topic_id, user_content, top_k=5)
        log.info("    RAG: %d chunk topildi  (%.2fs)", len(context_chunks), time.perf_counter() - t_rag)

    # 3. System prompt
    system_prompt = build_teacher_prompt(subject, topic, level, language, context_chunks)

    # 4. Kontekst
    messages = await build_context(db, chat_id, system_prompt)
    log.info("    kontekst: %d xabar LLM ga yuborildi", len(messages))

    # 5. Streaming
    t_llm = time.perf_counter()
    full_response = ""
    async for token in chat_stream(messages):
        full_response += token
        yield token

    tokens_out = len(full_response.split())
    llm_sec = time.perf_counter() - t_llm
    total_sec = time.perf_counter() - t0

    log.info(
        "<<< javob: ~%d so'z | LLM: %.2fs | jami: %.2fs",
        tokens_out, llm_sec, total_sec,
    )

    # 6. Saqlash
    duration_ms = int(total_sec * 1000)
    fake_resp = LLMResponse(
        content=full_response,
        model="gemini-2.5-flash",
        tokens_input=0,
        tokens_output=tokens_out,
        cost_usd=0.0,
    )
    async with AsyncSessionLocal() as new_db:
        await _save_message(new_db, chat_id, "assistant", full_response, fake_resp)
        await _log_llm(new_db, user_id, "chat", fake_resp, duration_ms)
