import time
import uuid

from sqlalchemy import delete, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import TopicMaterial
from app.llm import embed
from app.logger import get_logger
from app.rag.chunker import chunk_text

log = get_logger("edubot.rag")


async def index_topic(
    db: AsyncSession,
    topic_id: str | uuid.UUID,
    content: str,
    metadata: dict | None = None,
    replace: bool = True,
) -> int:
    topic_uuid = uuid.UUID(str(topic_id))
    t0 = time.perf_counter()

    if replace:
        await db.execute(
            delete(TopicMaterial).where(TopicMaterial.topic_id == topic_uuid)
        )

    chunks = chunk_text(content)
    log.info(">>> index: %d chunk embed qilinmoqda...", len(chunks))

    for i, chunk in enumerate(chunks):
        vector = await embed(chunk)
        db.add(TopicMaterial(
            topic_id=topic_uuid,
            chunk_text=chunk,
            embedding=vector,
            metadata_={**(metadata or {}), "chunk_index": i, "total_chunks": len(chunks)},
        ))

    await db.commit()
    log.info("<<< index: %d chunk saqlandi  (%.2fs)", len(chunks), time.perf_counter() - t0)
    return len(chunks)


async def retrieve(
    db: AsyncSession,
    topic_id: str | uuid.UUID,
    query: str,
    top_k: int = 5,
) -> list[str]:
    t0 = time.perf_counter()
    query_vec = await embed(query)
    vec_str = "[" + ",".join(str(v) for v in query_vec) + "]"

    await db.execute(text("SET LOCAL ivfflat.probes = 10"))
    result = await db.execute(
        text("""
            SELECT chunk_text
            FROM topic_materials
            WHERE topic_id = :topic_id
            ORDER BY embedding <=> CAST(:vec AS vector)
            LIMIT :k
        """),
        {"topic_id": str(topic_id), "vec": vec_str, "k": top_k},
    )
    rows = [row[0] for row in result.fetchall()]
    log.info("    RAG retrieve: %d/%d chunk  (%.2fs)", len(rows), top_k, time.perf_counter() - t0)
    return rows
