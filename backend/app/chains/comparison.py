"""Context Comparison chain: message alone vs. message with prior messages."""

from __future__ import annotations

import re
from typing import Any

from app.chains.base import StructuredChain
from app.prompts import comparison_prompt
from app.schemas import ContextComparison, ContextMessage


class ContextComparisonChain(StructuredChain[ContextComparison]):
    name = "context_comparison"
    schema = ContextComparison

    def build_prompt(self, payload: dict[str, Any]) -> tuple[str, str]:
        return comparison_prompt(
            message=payload["message"],
            context=payload["context"],
        )

    def fallback(self, payload: dict[str, Any]) -> ContextComparison:
        message: str = payload["message"]
        context: list[ContextMessage] = payload["context"]
        included = [item for item in context if item.include]
        markers = re.compile(
            r"\b(no|but|disagree|however|again|last time|late|failed|frustrat|upset|problem)\b",
            re.I,
        )
        drivers = [item for item in included if markers.search(item.content)][-3:]
        driver_ids = [item.id for item in drivers]
        message_is_curt = bool(
            re.search(r"\b(fine|whatever|do what you want|up to you|ok\.?)\b", message, re.I)
        )

        if not included:
            return ContextComparison(
                without_context_summary=(
                    "With no prior messages, the text can be read literally, but its tone and "
                    "practical meaning cannot be determined."
                ),
                with_context_summary="No prior messages were included, so there is nothing to compare.",
                delta="Include the messages just before this one to see whether the reading shifts.",
                driving_message_ids=[],
                shift="cannot_determine",
                confidence="high",
            )

        if driver_ids and message_is_curt:
            return ContextComparison(
                without_context_summary=(
                    "Read alone, the message can sound like neutral permission or a brief "
                    "decision hand-off. The text does not establish an emotional state."
                ),
                with_context_summary=(
                    "With the included prior messages, the same wording is more compatible with "
                    "frustration, fatigue, or resignation because the earlier exchange contains "
                    "disagreement or tension markers."
                ),
                delta=(
                    "The context does not prove a different intent, but it makes a strained "
                    "reading more plausible than it appeared from the message alone."
                ),
                driving_message_ids=driver_ids,
                shift="meaning_changed",
                confidence="medium",
            )

        if driver_ids:
            return ContextComparison(
                without_context_summary=(
                    "Read alone, the message leaves some uncertainty about tone, scope, or the "
                    "expected next step."
                ),
                with_context_summary=(
                    "The included context adds relevant background and may narrow the plausible "
                    "readings, but does not resolve all ambiguity."
                ),
                delta=(
                    "The prior messages provide useful constraints; the sender's intent still "
                    "cannot be determined from the text alone."
                ),
                driving_message_ids=driver_ids,
                shift="less_ambiguous",
                confidence="medium",
            )

        return ContextComparison(
            without_context_summary=(
                "Read alone, the message has the same basic meaning and the same tone "
                "uncertainty described in the interpretation cards."
            ),
            with_context_summary=(
                "The included prior messages do not contain strong disagreement or tone markers, "
                "so they do not materially change the reading."
            ),
            delta="No material shift detected in the visible text.",
            driving_message_ids=[],
            shift="no_material_change",
            confidence="medium",
        )
