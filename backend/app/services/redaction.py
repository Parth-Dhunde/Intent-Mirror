"""Opt-in PII redaction.

Only applied when the caller sets `redact_pii=true`. The API never logs message
content, and the response contains only the redacted text that was analyzed.
"""

from __future__ import annotations

import re

from app.schemas import ContextMessage

REDACTION_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.I), "[EMAIL]"),
    (re.compile(r"https?://[^\s<>()]+", re.I), "[URL]"),
    (re.compile(r"\b(?:\d[ -]*?){13,19}\b"), "[CARD]"),
    (re.compile(r"\b\d{3}-\d{2}-\d{4}\b"), "[SSN]"),
    (re.compile(r"\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b"), "[ACCOUNT]"),
    (re.compile(r"\b(?:sk|pk|api)[-_][A-Za-z0-9]{12,}\b", re.I), "[KEY]"),
    (re.compile(r"(?<!\d)(?:\+?\d[\d().\- ]{7,}\d)(?!\d)"), "[PHONE]"),
)


def redact_text(text: str) -> tuple[str, int]:
    """Replace recognizable identifiers and return the number of replacements."""
    redacted = text
    count = 0
    for pattern, replacement in REDACTION_PATTERNS:
        redacted, replacements = pattern.subn(replacement, redacted)
        count += replacements
    return redacted, count


def redact_context(messages: list[ContextMessage]) -> tuple[list[ContextMessage], int]:
    """Redact every included or excluded context message while preserving toggles."""
    output: list[ContextMessage] = []
    total = 0
    for message in messages:
        redacted, count = redact_text(message.content)
        total += count
        output.append(message.model_copy(update={"content": redacted}))
    return output, total


def redaction_note(enabled: bool, count: int) -> str:
    if not enabled:
        return "PII redaction was not requested. Your text was sent to the configured model provider as-is."
    if count == 0:
        return "PII redaction was requested; no recognizable identifiers were found."
    return (
        f"PII redaction was requested; {count} identifier(s) were replaced before the text "
        "was sent to the model."
    )
