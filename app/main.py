import time
from contextlib import asynccontextmanager

import redis.asyncio as aioredis
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.api.chat import router as chat_router
from app.api.embeddings import router as embeddings_router
from app.api.tests import router as tests_router
from app.config import settings
from app.db.session import engine
from app.logger import get_logger

log = get_logger("edubot.main")


@asynccontextmanager
async def lifespan(app: FastAPI):

    log.info("EduBot ishga tushmoqda [env=%s]", settings.app_env)

    async with engine.connect() as conn:
        await conn.exec_driver_sql("SELECT 1")
    log.info("DB ulanish: OK")

    app.state.redis = aioredis.from_url(settings.redis_url, decode_responses=True)
    try:
        await app.state.redis.ping()
        log.info("Redis ulanish: OK")
    except Exception:
        log.warning("Redis ulanmadi — cache o'chirilgan holda ishlaydi")

    log.info("Barcha routerlar ulandi. Tayyor!")
    yield

    log.info("EduBot to'xtatilmoqda...")
    await app.state.redis.aclose()
    await engine.dispose()
    log.info("Bye.")


app = FastAPI(
    title="EduBot — AI Core",
    version="1.0.0",
    docs_url="/docs",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def _request_log(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    ms = (time.perf_counter() - start) * 1000
    log.info(
        "%s %s → %d  (%.0f ms)",
        request.method,
        request.url.path,
        response.status_code,
        ms,
    )
    return response


app.include_router(chat_router)
app.include_router(tests_router)
app.include_router(embeddings_router)


@app.get("/health")
async def health():
    return {"status": "ok", "env": settings.app_env}
