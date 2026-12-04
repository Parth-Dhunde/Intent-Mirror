"""Small text utilities used by heuristic chains and the diff renderer."""

from __future__ import annotations

import re
from collections.abc import Iterable
from difflib import SequenceMatcher

from app.schemas import DiffToken, RewriteDiff

TOKEN_RE = re.compile(r"\S+\s*")
SENTENCE_RE = re.compile(r"(?<=[.!?])\s+")
WORD_RE = re.compile(r"[a-zA-Z][a-zA-Z'-]+")


def split_sentences(text: str) -> list[str]:
    """Split into human-sized sentences without adding or removing characters."""
    parts = [part.strip() for part in SENTENCE_RE.split(text.strip()) if part.strip()]
    return parts or ([text.strip()] if text.strip() else [])


def first_sentence(text: str, limit: int = 180) -> str:
    sentences = split_sentences(text)
    value = sentences[0] if sentences else text.strip()
    return value if len(value) <= limit else f"{value[: limit - 1].rstrip()}…"


def compact(text: str, limit: int = 220) -> str:
    value = " ".join(text.split())
    return value if len(value) <= limit else f"{value[: limit - 1].rstrip()}…"


def words(text: str) -> list[str]:
    return [match.group(0).lower() for match in WORD_RE.finditer(text)]


def contains_any(text: str, needles: Iterable[str]) -> bool:
    lowered = text.lower()
    return any(needle in lowered for needle in needles)


def find_quote(text: str, needles: Iterable[str], fallback: str | None = None) -> str:
    """Return an exact, short quote from `text` when a marker is found."""
    sentences = split_sentences(text)
    for needle in needles:
        lowered = needle.lower()
        for sentence in sentences:
            if lowered in sentence.lower():
                return compact(sentence, 220)
    if sentences:
        return compact(sentences[0], 220)
    return compact(fallback or text, 220)


def overlap_ratio(left: str, right: str) -> float:
    """Token overlap ratio, biased toward recall of the left side."""
    left_tokens = set(words(left))
    if not left_tokens:
        return 0.0
    right_tokens = set(words(right))
    return len(left_tokens & right_tokens) / len(left_tokens)


def new_numbers(text: str, reference: str) -> set[str]:
    """Numbers in `text` that do not appear in `reference`."""
    number_re = re.compile(r"\b\d+(?:[.,]\d+)?\b")
    reference_numbers = set(number_re.findall(reference))
    return set(number_re.findall(text)) - reference_numbers


def build_diff(before: str, after: str) -> RewriteDiff:
    """Word-level diff where whitespace is attached to the preceding token."""
    before_tokens = TOKEN_RE.findall(before)
    after_tokens = TOKEN_RE.findall(after)
    before_out: list[DiffToken] = []
    after_out: list[DiffToken] = []

    matcher = SequenceMatcher(a=before_tokens, b=after_tokens, autojunk=False)
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            before_out.extend(DiffToken(text=token, changed=False) for token in before_tokens[i1:i2])
            after_out.extend(DiffToken(text=token, changed=False) for token in after_tokens[j1:j2])
        else:
            if i2 > i1:
                before_out.extend(
                    DiffToken(text=token, changed=True) for token in before_tokens[i1:i2]
                )
            if j2 > j1:
                after_out.extend(DiffToken(text=token, changed=True) for token in after_tokens[j1:j2])
    return RewriteDiff(before=before_out, after=after_out)


def context_as_lines(messages: Iterable[object]) -> str:
    """Render context for prompts without leaking anything that was excluded."""
    lines: list[str] = []
    for message in messages:
        role = getattr(message, "role", "other")
        content = getattr(message, "content", "")
        message_id = getattr(message, "id", "ctx")
        lines.append(f"[{message_id}] {role}: {content}")
    return "\n".join(lines) if lines else "(no prior messages included)"
