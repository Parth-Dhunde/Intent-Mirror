"""Ambiguity Classifier chain."""

from __future__ import annotations

import re
from typing import Any

from app.chains.base import StructuredChain
from app.prompts import ambiguity_prompt
from app.schemas import AmbiguityAssessment, AmbiguityTag, AmbiguityType, ContextMessage


class AmbiguityChain(StructuredChain[AmbiguityAssessment]):
    name = "ambiguity_classifier"
    schema = AmbiguityAssessment

    def build_prompt(self, payload: dict[str, Any]) -> tuple[str, str]:
        return ambiguity_prompt(
            message=payload["message"],
            context=payload["context"],
            relationship_type=payload["relationship_type"],
        )

    def fallback(self, payload: dict[str, Any]) -> AmbiguityAssessment:
        message: str = payload["message"]
        context: list[ContextMessage] = payload["context"]
        lowered = message.lower()
        word_count = len(re.findall(r"\b\w+\b", message))
        tags: list[AmbiguityTag] = []

        def add(kind: AmbiguityType, confidence: str, explanation: str) -> None:
            if len(tags) < 4 and all(tag.type != kind for tag in tags):
                tags.append(
                    AmbiguityTag(
                        type=kind,
                        confidence=confidence,  # type: ignore[arg-type]
                        explanation=explanation,
                    )
                )

        if any(marker in lowered for marker in ("fine", "whatever", "obviously", "seriously")):
            add(
                "tone",
                "high",
                "The wording carries several possible tones, from neutral to frustrated.",
            )

        if any(marker in lowered for marker in ("great.", "thanks a lot", "cool.", "sure.")):
            add(
                "sarcasm",
                "medium",
                "A short positive phrase can be sincere or sarcastic without more context.",
            )

        if any(
            marker in lowered
            for marker in ("whatever", "if you say so", "i guess", "don't bother", "no need")
        ):
            add(
                "passive_aggression",
                "medium",
                "The phrase may signal withdrawal or disagreement rather than a neutral statement.",
            )

        if word_count <= 5 and message.endswith("."):
            add(
                "over_brevity",
                "high",
                "The message is very short, so tone and intent have to be inferred from context.",
            )

        if re.search(r"\b(this|that|it|the issue|the thing)\b", lowered) and word_count <= 18:
            add(
                "missing_referent",
                "medium",
                "The message refers to something without naming it, which may require shared context.",
            )

        if re.search(r"\b(soon|later|asap|when you can|end of day)\b", lowered):
            add(
                "deadline",
                "medium",
                "The timing is described loosely and may be read differently by different readers.",
            )

        if any(marker in lowered for marker in ("some", "a few", "stuff", "etc", "and so on", "help out")):
            add(
                "scope",
                "medium",
                "The amount or boundary of the request is not fully specified.",
            )

        if any(marker in lowered for marker in ("you forgot", "you failed", "should have", "again", "still")):
            add(
                "blame",
                "medium",
                "The wording can be read as a factual note or as criticism of the recipient.",
            )

        if any(
            marker in lowered
            for marker in (
                "circle back",
                "touch base",
                "ballpark",
                "low-hanging fruit",
                "piece of cake",
                "under the weather",
            )
        ):
            add(
                "cultural_idiom",
                "medium",
                "An idiom may be interpreted literally by readers unfamiliar with it.",
            )

        if not tags:
            included = [item for item in context if item.include]
            if not included:
                add(
                    "none",
                    "medium",
                    "No strong ambiguity marker was found in the message itself, but tone and "
                    "intent cannot be fully determined without context.",
                )
            else:
                add(
                    "none",
                    "high",
                    "No strong ambiguity marker was found in the visible text.",
                )

        primary = max(
            tags,
            key=lambda tag: {"high": 3, "medium": 2, "low": 1}[tag.confidence],
        )
        if primary.type == "none":
            summary = (
                "The text looks fairly explicit, but a complete reading still depends on the "
                "relationship and prior conversation."
            )
            confidence = "medium"
        else:
            summary = (
                "The main ambiguity is "
                + primary.type.replace("_", " ")
                + ". "
                + primary.explanation
                + " The message alone cannot settle the sender's intent."
            )
            confidence = primary.confidence

        return AmbiguityAssessment(
            primary_type=primary.type,
            summary=summary,
            confidence=confidence,
            tags=tags,
        )
