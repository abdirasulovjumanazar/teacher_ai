import logging
from collections.abc import AsyncIterator

from app.config import settings
from app.llm.base import BaseLLMProvider, LLMResponse, Message

logger = logging.getLogger(__name__)


def _make_provider(name: str) -> BaseLLMProvider:
    if name == "gemini":
        from app.llm.gemini import GeminiProvider
        return GeminiProvider()
    raise ValueError(f"Noma'lum LLM provayder: {name}")


def get_primary() -> BaseLLMProvider:
    return _make_provider(settings.llm_provider)


def get_fallback() -> BaseLLMProvider | None:
    return None


async def chat_stream(messages: list[Message], **kwargs) -> AsyncIterator[str]:
    """Streaming — asosiy ishlamasa fallback ga o'tadi."""
    try:
        async for token in await _stream_from(get_primary(), messages, **kwargs):
            yield token
    except Exception as e:
        fallback = get_fallback()
        if fallback is None:
            raise
        logger.warning("Asosiy LLM xato (%s), fallback ishlatilmoqda", e)
        async for token in await _stream_from(fallback, messages, **kwargs):
            yield token


async def _stream_from(
    provider: BaseLLMProvider,
    messages: list[Message],
    **kwargs,
) -> AsyncIterator[str]:
    return provider.chat_stream(messages, **kwargs)


async def chat_complete(messages: list[Message], **kwargs) -> LLMResponse:
    """To'liq javob — asosiy ishlamasa fallback."""
    try:
        return await get_primary().chat_complete(messages, **kwargs)
    except Exception as e:
        fallback = get_fallback()
        if fallback is None:
            raise
        logger.warning("Asosiy LLM xato (%s), fallback ishlatilmoqda", e)
        return await fallback.chat_complete(messages, **kwargs)


async def structured_output(messages: list[Message], **kwargs) -> tuple[dict, LLMResponse]:
    """JSON javob — asosiy ishlamasa fallback."""
    try:
        return await get_primary().structured_output(messages, **kwargs)
    except Exception as e:
        fallback = get_fallback()
        if fallback is None:
            raise
        logger.warning("Asosiy LLM xato (%s), fallback ishlatilmoqda", e)
        return await fallback.structured_output(messages, **kwargs)


async def embed(text: str) -> list[float]:
    """Embedding — asosiy ishlamasa fallback."""
    try:
        return await get_primary().embed(text)
    except Exception as e:
        fallback = get_fallback()
        if fallback is None:
            raise
        logger.warning("Embedding asosiy xato (%s), fallback ishlatilmoqda", e)
        return await fallback.embed(text)
