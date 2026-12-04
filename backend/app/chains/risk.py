"""Risk Triage chain: decide whether a full analysis is worth showing."""

from __future__ import annotations

import re
from typing import Any

from app.chains.base import StructuredChain
from app.prompts import risk_prompt
from app.schemas import ContextMessage, RiskAssessment, RiskLevel


def _risk_level(score: int) -> RiskLevel:
    if score >= 65:
        return "high"
    if score >= 35:
        return "medium"
    return "low"


class RiskTriageChain(StructuredChain[RiskAssessment]):
    name = "risk_triage"
    schema = RiskAssessment

    def build_prompt(self, payload: dict[str, Any]) -> tuple[str, str]:
        return risk_prompt(
            message=payload["message"],
            context=payload["context"],
            relationship_type=payload["relationship_type"],
        )

    def validate(self, result: RiskAssessment, payload: dict[str, Any]) -> RiskAssessment:
        level = _risk_level(result.score)
        return result.model_copy(
            update={
                "level": level,
                "should_analyze": level != "low",
            }
        )

    def fallback(self, payload: dict[str, Any]) -> RiskAssessment:
        message: str = payload["message"]
        context: list[ContextMessage] = payload["context"]
        relationship: str = payload["relationship_type"]
        lowered = message.lower().strip()
        triggers: list[str] = []
        score = 20

        word_count = len(re.findall(r"\b\w+\b", message))
        if word_count <= 6 and message.endswith("."):
            score += 15
            triggers.append("very short message")

        terse_markers = (
            "fine",
            "whatever",
            "do what you want",
            "do whatever",
            "up to you",
            "ok.",
            "k.",
            "sure.",
            "noted.",
        )
        if any(marker in lowered for marker in terse_markers):
            score += 30
            triggers.append("terse or potentially loaded wording")

        if re.search(r"\b(asap|immediately|right now)\b", lowered):
            score += 10
            triggers.append("urgency without a specific deadline")

        if any(marker in lowered for marker in ("again", "still", "as i said", "per my last email")):
            score += 16
            triggers.append("repeated-issue language")

        if any(marker in lowered for marker in ("no offense", "don't take this the wrong way")):
            score += 12
            triggers.append("pre-emptive defensiveness")

        if any(marker in lowered for marker in ("should have", "you need to", "you failed", "you forgot")):
            score += 12
            triggers.append("possible blame framing")

        if re.search(r"\b(we need to talk|can we talk)\b", lowered):
            score += 18
            triggers.append("unspecified serious conversation")

        if lowered.count("!") >= 2 or "???" in message:
            score += 10
            triggers.append("punctuation intensity")

        letters = [char for char in message if char.isalpha()]
        if letters and sum(char.isupper() for char in letters) / len(letters) > 0.6:
            score += 18
            triggers.append("all-caps text")

        if word_count >= 18 and not triggers:
            score -= 12

        if re.search(r"\b(by|before)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d)", lowered):
            score -= 8

        if relationship in {"partner", "friend", "family"} and triggers:
            score += 5
            triggers.append("close personal relationship")

        included = [item for item in context if item.include]
        if included and any(
            re.search(r"\b(no|but|disagree|however|again|last time|failed|late)\b", item.content.lower())
            for item in included
        ):
            score += 8
            triggers.append("prior tension in context")

        score = max(0, min(100, score))
        level = _risk_level(score)
        if level == "low":
            rationale = (
                "The wording is explicit and the visible text does not contain strong markers "
                "of competing readings. A full analysis is probably unnecessary."
            )
        elif level == "medium":
            rationale = (
                "Some wording could be read in more than one way. A short analysis may help, "
                "but the message is not necessarily problematic."
            )
        else:
            rationale = (
                "The message is brief or emotionally loaded enough that several materially "
                "different readings are plausible. Context may change the interpretation."
            )

        return RiskAssessment(
            level=level,
            score=score,
            rationale=rationale,
            should_analyze=level != "low",
            triggers=triggers[:6],
        )
