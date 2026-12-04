"""Clarification Assistant chain for low-confidence or context-dependent readings."""

from __future__ import annotations

import re
from typing import Any

from app.chains.base import StructuredChain
from app.prompts import clarification_prompt
from app.schemas import ClarificationQuestion, ClarificationSet, ContextMessage


class ClarificationChain(StructuredChain[ClarificationSet]):
    name = "clarification_assistant"
    schema = ClarificationSet

    def build_prompt(self, payload: dict[str, Any]) -> tuple[str, str]:
        return clarification_prompt(
            message=payload["message"],
            context=payload["context"],
            interpretations_json=payload["interpretations_json"],
        )

    def fallback(self, payload: dict[str, Any]) -> ClarificationSet:
        message: str = payload["message"]
        context: list[ContextMessage] = payload["context"]
        included = [item for item in context if item.include]
        questions: list[ClarificationQuestion] = []

        if not included:
            questions.append(
                ClarificationQuestion(
                    id="clarify_context",
                    target="sender",
                    question="What happened in the conversation just before this message?",
                    why=(
                        "The earlier exchange may determine whether this reads as neutral, "
                        "frustrated, or something else."
                    ),
                )
            )

        if re.search(r"\b(whatever|fine|it|this|that)\b", message.lower()):
            questions.append(
                ClarificationQuestion(
                    id="clarify_referent",
                    target="sender",
                    question="What do you want the recipient to do or understand after reading this?",
                    why="Naming the desired outcome makes the message less dependent on tone and shared context.",
                )
            )
        else:
            questions.append(
                ClarificationQuestion(
                    id="clarify_intent",
                    target="sender",
                    question="What is the one thing you most want the recipient to take away?",
                    why="A clear intended takeaway helps separate your meaning from possible tone readings.",
                )
            )

        if len(questions) < 2:
            questions.append(
                ClarificationQuestion(
                    id="clarify_recipient",
                    target="recipient",
                    question="How did you read my last message?",
                    why="An explicit check can reveal a misunderstanding before it affects the work or relationship.",
                )
            )

        return ClarificationSet(questions=questions[:2])
