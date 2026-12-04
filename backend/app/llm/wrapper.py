"""LangChain-based structured-output wrapper.

The rest of the app depends on the tiny `StructuredLLM` protocol, not on a
specific vendor. `None` means "use the deterministic heuristic chains", which is
the default so the project runs without credentials.
"""

from __future__ import annotations

import logging
import os
from typing import Protocol, TypeVar

from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel

from app.config import Settings

logger = logging.getLogger(__name__)
SchemaT = TypeVar("SchemaT", bound=BaseModel)


class LLMInvocationError(RuntimeError):
    """Raised when a configured provider cannot return a valid structured result."""


class StructuredLLM(Protocol):
    provider_name: str

    def structured(
        self,
        system: str,
        human: str,
        schema: type[SchemaT],
    ) -> SchemaT:
        """Return a Pydantic-validated structured output."""
        ...


class LangChainStructuredLLM:
    """Wrap a LangChain chat model with JSON-schema structured output."""

    def __init__(self, model: object, provider_name: str) -> None:
        self._model = model
        self.provider_name = provider_name

    def structured(
        self,
        system: str,
        human: str,
        schema: type[SchemaT],
    ) -> SchemaT:
        prompt = ChatPromptTemplate.from_messages(
            [
                ("system", system),
                ("human", human),
            ]
        )
        last_error: Exception | None = None

        # Prefer strict JSON schema mode; retry without the method argument for
        # providers/versions that only expose function-calling style output.
        for method in ("json_schema", None):
            try:
                if method is None:
                    structured_model = self._model.with_structured_output(schema)
                else:
                    structured_model = self._model.with_structured_output(schema, method=method)
                result = (prompt | structured_model).invoke({})
                if isinstance(result, schema):
                    return result
                return schema.model_validate(result)
            except Exception as exc:  # noqa: BLE001 - provider exceptions vary widely
                last_error = exc
                logger.warning(
                    "Structured output attempt failed for provider=%s method=%s error=%s",
                    self.provider_name,
                    method or "default",
                    type(exc).__name__,
                )

        raise LLMInvocationError(
            f"The {self.provider_name} provider did not return a valid {schema.__name__}."
        ) from last_error


def _env_key(explicit: str | None, standard_name: str) -> str | None:
    return explicit or os.getenv(standard_name)


def create_llm(settings: Settings) -> StructuredLLM | None:
    """Create a provider client, or return None to use heuristic chains."""
    provider = settings.llm_provider
    if provider == "mock":
        return None

    try:
        if provider == "openai":
            key = _env_key(settings.openai_api_key, "OPENAI_API_KEY")
            if not key:
                logger.warning("OpenAI selected without an API key; using heuristic chains.")
                return None
            from langchain_openai import ChatOpenAI

            model = ChatOpenAI(
                model=settings.llm_model or "gpt-4o-mini",
                temperature=settings.temperature,
                api_key=key,
            )
            return LangChainStructuredLLM(model, provider)

        if provider == "anthropic":
            key = _env_key(settings.anthropic_api_key, "ANTHROPIC_API_KEY")
            if not key:
                logger.warning("Anthropic selected without an API key; using heuristic chains.")
                return None
            from langchain_anthropic import ChatAnthropic

            model = ChatAnthropic(
                model=settings.llm_model or "claude-3-5-sonnet-latest",
                temperature=settings.temperature,
                api_key=key,
            )
            return LangChainStructuredLLM(model, provider)

        if provider == "google":
            key = _env_key(settings.google_api_key, "GOOGLE_API_KEY")
            if not key:
                logger.warning("Google selected without an API key; using heuristic chains.")
                return None
            from langchain_google_genai import ChatGoogleGenerativeAI

            model = ChatGoogleGenerativeAI(
                model=settings.llm_model or "gemini-1.5-flash",
                temperature=settings.temperature,
                google_api_key=key,
            )
            return LangChainStructuredLLM(model, provider)
    except ImportError:
        logger.warning(
            "Provider package for %s is not installed; using heuristic chains.",
            provider,
        )
        return None

    logger.warning("Unknown provider %s; using heuristic chains.", provider)
    return None
