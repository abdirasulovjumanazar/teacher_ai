import uuid

import tiktoken
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Message as DBMessage
from app.llm import chat_complete
from app.llm.base import Message as LLMMessage

_enc = tiktoken.get_encoding("cl100k_base")

MAX_CONTEXT_TOKENS = 8_000
KEEP_PAIRS = 6  # oxirgi 6 savol-javob jufti


def _token_count(text: str) -> int:
    return len(_enc.encode(text))


async def _load_messages(db: AsyncSession, chat_id: uuid.UUID) -> list[DBMessage]:
    result = await db.execute(
        select(DBMessage)
        .where(DBMessage.chat_id == chat_id)
        .where(DBMessage.role.in_(["user", "assistant"]))
        .order_by(DBMessage.created_at)
    )
    return list(result.scalars().all())


async def _summarize(messages: list[DBMessage]) -> str:
    text = "\n".join(f"{m.role}: {m.content}" for m in messages)
    resp = await chat_complete([
        LLMMessage(
            role="system",
            content="Quyidagi suhbatni 2-3 jumlada qisqacha xulosalab ber. Faqat xulosa matnini yoz.",
        ),
        LLMMessage(role="user", content=text),
    ])
    return resp.content


async def build_context(
    db: AsyncSession,
    chat_id: uuid.UUID,
    system_content: str,
) -> list[LLMMessage]:
    """
    System prompt + (xulosa?) + oxirgi KEEP_PAIRS juft xabarlarni qaytaradi.
    Umumiy token soni MAX_CONTEXT_TOKENS dan oshsa eski xabarlar summarize qilinadi.
    """
    system_msg = LLMMessage(role="system", content=system_content)
    all_msgs = await _load_messages(db, chat_id)

    cutoff = KEEP_PAIRS * 2
    recent = all_msgs[-cutoff:]
    older = all_msgs[:-cutoff]

    recent_llm = [LLMMessage(role=m.role, content=m.content) for m in recent]

    total_tokens = _token_count(system_content) + sum(
        _token_count(m.content) for m in recent
    )

    if older and total_tokens > MAX_CONTEXT_TOKENS:
        summary_text = await _summarize(older)
        summary_msg = LLMMessage(
            role="assistant",
            content=f"[Oldingi suhbat xulosa: {summary_text}]",
        )
        return [system_msg, summary_msg] + recent_llm

    return [system_msg] + recent_llm
