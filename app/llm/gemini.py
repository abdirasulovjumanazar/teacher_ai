import json
from collections.abc import AsyncIterator

from google import genai
from google.genai import types
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from app.config import settings
from app.llm.base import BaseLLMProvider, LLMResponse, Message, calc_cost

_client = genai.Client(api_key=settings.google_api_key)

_RETRY = dict(
    stop=stop_after_attempt(5),
    wait=wait_exponential(multiplier=2, min=2, max=20),
    retry=retry_if_exception_type(Exception),
    reraise=True,
)


def _split_system(messages: list[Message]) -> tuple[str, list[Message]]:
    system = ""
    rest = []
    for m in messages:
        if m.role == "system":
            system = m.content
        else:
            rest.append(m)
    return system, rest


def _to_contents(messages: list[Message]) -> list[types.Content]:
    result = []
    for m in messages:
        role = "model" if m.role == "assistant" else "user"
        result.append(types.Content(role=role, parts=[types.Part(text=m.content)]))
    return result


class GeminiProvider(BaseLLMProvider):

    async def chat_stream(
        self,
        messages: list[Message],
        timeout: int = 60,
        **kwargs,
    ) -> AsyncIterator[str]:
        system, rest = _split_system(messages)
        config = types.GenerateContentConfig(
            system_instruction=system or None,
            temperature=0.7,
            max_output_tokens=2048,
        )
        async for chunk in await _client.aio.models.generate_content_stream(
            model=settings.llm_model,
            contents=_to_contents(rest),
            config=config,
        ):
            if chunk.text:
                yield chunk.text

    @retry(**_RETRY)
    async def chat_complete(
        self,
        messages: list[Message],
        timeout: int = 60,
        **kwargs,
    ) -> LLMResponse:
        system, rest = _split_system(messages)
        config = types.GenerateContentConfig(
            system_instruction=system or None,
            temperature=0.7,
            max_output_tokens=2048,
        )
        response = await _client.aio.models.generate_content(
            model=settings.llm_model,
            contents=_to_contents(rest),
            config=config,
        )
        usage = response.usage_metadata
        tokens_in = usage.prompt_token_count or 0
        tokens_out = usage.candidates_token_count or 0

        return LLMResponse(
            content=response.text,
            model=settings.llm_model,
            tokens_input=tokens_in,
            tokens_output=tokens_out,
            cost_usd=calc_cost(settings.llm_model, tokens_in, tokens_out),
        )

    @retry(**_RETRY)
    async def structured_output(
        self,
        messages: list[Message],
        timeout: int = 120,
        **kwargs,
    ) -> tuple[dict, LLMResponse]:
        system, rest = _split_system(messages)
        config = types.GenerateContentConfig(
            system_instruction=system or None,
            temperature=0.3,
            max_output_tokens=4096,
            response_mime_type="application/json",
        )
        response = await _client.aio.models.generate_content(
            model=settings.llm_model,
            contents=_to_contents(rest),
            config=config,
        )
        usage = response.usage_metadata
        tokens_in = usage.prompt_token_count or 0
        tokens_out = usage.candidates_token_count or 0

        data = json.loads(response.text)
        llm_resp = LLMResponse(
            content=response.text,
            model=settings.llm_model,
            tokens_input=tokens_in,
            tokens_output=tokens_out,
            cost_usd=calc_cost(settings.llm_model, tokens_in, tokens_out),
        )
        return data, llm_resp

    @retry(**_RETRY)
    async def embed(self, text: str) -> list[float]:
        response = await _client.aio.models.embed_content(
            model=settings.embedding_model,
            contents=text,
            config=types.EmbedContentConfig(
                task_type="RETRIEVAL_DOCUMENT",
                output_dimensionality=768,
            ),
        )
        return response.embeddings[0].values
