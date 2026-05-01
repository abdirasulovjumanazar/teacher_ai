from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.rag.pipeline import index_topic, retrieve

router = APIRouter(prefix="/api/ai/embeddings", tags=["embeddings"])


class IndexRequest(BaseModel):
    topic_id: UUID
    content: str
    metadata: dict | None = None
    replace: bool = True


class IndexResponse(BaseModel):
    topic_id: UUID
    chunks_saved: int


class RetrieveRequest(BaseModel):
    topic_id: UUID
    query: str
    top_k: int = 5


class RetrieveResponse(BaseModel):
    chunks: list[str]


@router.post("/index", response_model=IndexResponse, summary="Mavzu materialini DB ga yuklash (admin)")
async def index_material(
    body: IndexRequest,
    db: AsyncSession = Depends(get_db),
):
    if not body.content.strip():
        raise HTTPException(status_code=422, detail="content bo'sh bo'lishi mumkin emas")

    saved = await index_topic(
        db=db,
        topic_id=body.topic_id,
        content=body.content,
        metadata=body.metadata,
        replace=body.replace,
    )
    return IndexResponse(topic_id=body.topic_id, chunks_saved=saved)


@router.post("/retrieve", response_model=RetrieveResponse, summary="Savolga yaqin chunk qidirish")
async def retrieve_chunks(
    body: RetrieveRequest,
    db: AsyncSession = Depends(get_db),
):
    chunks = await retrieve(
        db=db,
        topic_id=body.topic_id,
        query=body.query,
        top_k=body.top_k,
    )
    return RetrieveResponse(chunks=chunks)
