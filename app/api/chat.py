import json
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Chat
from app.db.models import Message as DBMessage
from app.db.session import get_db
from app.services.chat_service import stream_teacher_response

router = APIRouter(prefix="/api/ai/chat", tags=["chat"])


# ---------- Schemas ----------

class StartChatRequest(BaseModel):
    user_id: uuid.UUID
    topic_id: uuid.UUID | None = None
    subject: str
    topic: str
    level: Literal["beginner", "intermediate", "advanced"] = "intermediate"
    language: Literal["uz", "ru", "en"] = "uz"


class StartChatResponse(BaseModel):
    chat_id: uuid.UUID


class SendMessageRequest(BaseModel):
    content: str


class MessageOut(BaseModel):
    id: uuid.UUID
    role: str
    content: str
    created_at: str


class HistoryResponse(BaseModel):
    chat_id: uuid.UUID
    messages: list[MessageOut]


# ---------- Endpoints ----------

@router.post("/start", response_model=StartChatResponse, summary="Yangi suhbat boshlash")
async def start_chat(
    body: StartChatRequest,
    db: AsyncSession = Depends(get_db),
):
    chat = Chat(
        user_id=body.user_id,
        topic_id=body.topic_id,
        title=body.subject,
        language=body.language,
        settings={
            "subject": body.subject,
            "topic": body.topic,
            "level": body.level,
            "language": body.language,
        },
    )
    db.add(chat)
    await db.commit()
    await db.refresh(chat)
    return StartChatResponse(chat_id=chat.id)


@router.post("/{chat_id}/message", summary="Xabar yuborish — SSE streaming javob")
async def send_message(
    chat_id: uuid.UUID,
    body: SendMessageRequest,
    db: AsyncSession = Depends(get_db),
):
    # Chatni yuklash
    result = await db.execute(select(Chat).where(Chat.id == chat_id))
    chat = result.scalar_one_or_none()
    if chat is None:
        raise HTTPException(status_code=404, detail="Chat topilmadi")

    settings = chat.settings or {}
    subject  = settings.get("subject", "Umumiy")
    topic    = settings.get("topic", "Umumiy mavzu")
    level    = settings.get("level", "intermediate")
    language = settings.get("language", "uz")

    async def event_stream():
        try:
            async for token in stream_teacher_response(
                db=db,
                chat_id=chat_id,
                user_id=chat.user_id,
                user_content=body.content,
                topic_id=chat.topic_id,
                subject=subject,
                topic=topic,
                level=level,
                language=language,
            ):
                yield f"data: {json.dumps({'token': token}, ensure_ascii=False)}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
        finally:
            yield "data: [DONE]\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@router.get("/{chat_id}/history", response_model=HistoryResponse, summary="Suhbat tarixini olish")
async def get_history(
    chat_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Chat).where(Chat.id == chat_id))
    if result.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Chat topilmadi")

    msgs_result = await db.execute(
        select(DBMessage)
        .where(DBMessage.chat_id == chat_id)
        .where(DBMessage.role.in_(["user", "assistant"]))
        .order_by(DBMessage.created_at)
    )
    messages = msgs_result.scalars().all()

    return HistoryResponse(
        chat_id=chat_id,
        messages=[
            MessageOut(
                id=m.id,
                role=m.role,
                content=m.content,
                created_at=m.created_at.isoformat(),
            )
            for m in messages
        ],
    )


@router.delete("/{chat_id}", summary="Suhbatni o'chirish")
async def delete_chat(
    chat_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Chat).where(Chat.id == chat_id))
    chat = result.scalar_one_or_none()
    if chat is None:
        raise HTTPException(status_code=404, detail="Chat topilmadi")
    await db.delete(chat)
    await db.commit()
    return {"deleted": True, "chat_id": chat_id}
