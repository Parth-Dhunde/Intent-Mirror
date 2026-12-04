"""Base class shared by all analysis chains."""

from __future__ import annotations

import logging
from typing import Any, Generic, TypeVar

from pydantic import BaseModel

from app.llm.wrapper import StructuredLLM

logger = logging.getLogger(__name__)
OutputT = TypeVar("OutputT", bound=BaseModel)


class StructuredChain(Generic[OutputT]):
    """A prompt + structured schema + local fallback.

    When an LLM is configured, the prompt is executed through LangChain's
    `with_structured_output`. If the provider fails and fallback is enabled, the
    deterministic fallback keeps the product usable instead of returning a 500.
    """

    name = "chain"
    schema: type[OutputT]

    def __init__(self, llm: StructuredLLM | None, fallback_enabled: bool = True) -> None:
        self.llm = llm
        self.fallback_enabled = fallback_enabled

    def build_prompt(self, payload: dict[str, Any]) -> tuple[str, str]:
        raise NotImplementedError

    def fallback(self, payload: dict[str, Any]) -> OutputT:
        raise NotImplementedError

    def validate(self, result: OutputT, payload: dict[str, Any]) -> OutputT:
        """Hook for semantic validation (for example, interpretation count)."""
        return result

    def run(self, payload: dict[str, Any]) -> OutputT:
        if self.llm is None:
            return self.validate(self.fallback(payload), payload)

        system, human = self.build_prompt(payload)
        try:
            result = self.llm.structured(system, human, self.schema)
            return self.validate(result, payload)
        except Exception as exc:  # noqa: BLE001 - provider and validation errors vary
            logger.warning(
                "Chain %s failed via provider=%s error=%s",
                self.name,
                getattr(self.llm, "provider_name", "unknown"),
                type(exc).__name__,
            )
            if not self.fallback_enabled:
                raise
            return self.validate(self.fallback(payload), payload)

    @property
    def provider_name(self) -> str:
        return getattr(self.llm, "provider_name", "heuristic") if self.llm else "heuristic"
