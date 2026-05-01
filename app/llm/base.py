from abc import ABC, abstractmethod
from collections.abc import AsyncIterator
from dataclasses import dataclass, field
from typing import Literal

from pydantic import BaseModel


class Message(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str


@dataclass
class LLMResponse:
    content: str
    model: str
    tokens_input: int = 0
    tokens_output: int = 0
    cost_usd: float = 0.0


# (dollar per token)
MODEL_COSTS: dict[str, dict[str, float]] = {
    "gemini-2.5-flash":  {"input": 0.15 / 1_000_000, "output": 0.60 / 1_000_000},
    "gemini-2.0-flash":  {"input": 0.10 / 1_000_000, "output": 0.40 / 1_000_000},
    "gemini-1.5-pro":    {"input": 1.25 / 1_000_000, "output": 5.00 / 1_000_000},
    "gpt-4o-mini":       {"input": 0.15 / 1_000_000, "output": 0.60 / 1_000_000},
    "gpt-4o":            {"input": 2.50 / 1_000_000, "output": 10.00 / 1_000_000},
}


def calc_cost(model: str, tokens_in: int, tokens_out: int) -> float:
    rates = MODEL_COSTS.get(model, {"input": 0.0, "output": 0.0})
    return tokens_in * rates["input"] + tokens_out * rates["output"]


class BaseLLMProvider(ABC):

    @abstractmethod
    async def chat_stream(
        self,
        messages: list[Message],
        timeout: int = 60,
        **kwargs,
    ) -> AsyncIterator[str]:
        """Token-by-token streaming (SSE uchun)."""
        ...

    @abstractmethod
    async def chat_complete(
        self,
        messages: list[Message],
        timeout: int = 60,
        **kwargs,
    ) -> LLMResponse:
        """To'liq javob (summarize, baholash uchun)."""
        ...

    @abstractmethod
    async def structured_output(
        self,
        messages: list[Message],
        timeout: int = 120,
        **kwargs,
    ) -> tuple[dict, LLMResponse]:
        """JSON formatda qat'iy javob (test generatsiya, baholash uchun)."""
        ...

    @abstractmethod
    async def embed(self, text: str) -> list[float]:
        """Matnni vektorga aylantirish (RAG uchun)."""
        ...
