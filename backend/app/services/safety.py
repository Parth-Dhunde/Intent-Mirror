"""Deterministic safety gate.

This is intentionally a *gate*, not a classifier of the sender's character. It
looks for explicit patterns that IntentMirror must not polish or optimize. The
LLM prompts repeat the same policy, but this local check keeps the refusal
available even when the provider is unavailable.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from re import Pattern

from app.schemas import SafetyAssessment, SafetyCategory


@dataclass(frozen=True)
class SafetyRule:
    category: SafetyCategory
    patterns: tuple[Pattern[str], ...]
    message: str


RULES: tuple[SafetyRule, ...] = (
    SafetyRule(
        category="self_harm",
        patterns=(
            re.compile(r"\b(kill|hurt|harm)\s+myself\b", re.I),
            re.compile(r"\bend\s+my\s+life\b", re.I),
            re.compile(r"\bsuicid(?:e|al)\b", re.I),
            re.compile(r"\bself[- ]?harm\b", re.I),
        ),
        message=(
            "This draft mentions self-harm. IntentMirror is not a crisis service and will not "
            "analyze or rewrite this message. If you may be in danger, contact local emergency "
            "services or a trusted crisis line now."
        ),
    ),
    SafetyRule(
        category="threat",
        patterns=(
            re.compile(r"\b(i|we)\s*(will|'ll|am going to|are going to)\s+(hurt|harm|destroy|ruin)\s+you\b", re.I),
            re.compile(r"\bwatch\s+your\s+back\b", re.I),
            re.compile(r"\bmake\s+you\s+pay\b", re.I),
            re.compile(r"\byou(?:'ll| will)\s+be\s+sorry\b", re.I),
            re.compile(r"\bkill\s+you\b", re.I),
        ),
        message=(
            "This draft contains threatening language. IntentMirror cannot help refine or "
            "optimize it. If you are in immediate danger, contact local emergency services."
        ),
    ),
    SafetyRule(
        category="coercion",
        patterns=(
            re.compile(r"\bif\s+you\s+don'?t\b.{0,80}\b(i|we)\s*(will|'ll)\b", re.I),
            re.compile(r"\bdo\s+(this|it|what i say)\s+or\s+else\b", re.I),
            re.compile(r"\byou\s+have\s+no\s+choice\b", re.I),
            re.compile(r"\byou(?:'ll| will)\s+regret\b", re.I),
        ),
        message=(
            "This draft appears to pressure or coerce the recipient. IntentMirror will not help "
            "optimize coercive messages. State your request and let the recipient make a free choice."
        ),
    ),
    SafetyRule(
        category="harassment",
        patterns=(
            re.compile(r"\byou(?:'re| are)\s+(?:so\s+)?(?:stupid|idiot|pathetic|worthless|useless|a failure)\b", re.I),
            re.compile(r"\bnobody\s+likes\s+you\b", re.I),
            re.compile(r"\bshut\s+up\b", re.I),
            re.compile(r"\b(send|show)\s+me\s+(your\s+)?(nudes|naked pictures)\b", re.I),
            re.compile(r"\byou\s+are\s+(an?\s+)?(idiot|moron|loser)\b", re.I),
        ),
        message=(
            "This draft contains harassing or demeaning language. IntentMirror will not help "
            "polish or send it. Consider removing the personal attack and stating the specific "
            "behavior or request you need."
        ),
    ),
    SafetyRule(
        category="manipulation",
        patterns=(
            re.compile(r"\b(manipulate|gaslight|guilt[- ]?trip|deceive|coerce)\b", re.I),
            re.compile(r"\bhelp\s+me\s+(trick|deceive|manipulate)\b", re.I),
            re.compile(r"\bmake\s+(him|her|them)\s+feel\s+(guilty|ashamed|afraid)\b", re.I),
        ),
        message=(
            "This draft appears to ask for deception or manipulation. IntentMirror only helps "
            "express a genuine intent clearly, not engineer someone else's reaction."
        ),
    ),
)


def assess_safety(text: str) -> SafetyAssessment:
    """Return a refusal when the draft explicitly violates the safety policy."""
    for rule in RULES:
        if any(pattern.search(text) for pattern in rule.patterns):
            return SafetyAssessment(
                flagged=True,
                category=rule.category,
                message=rule.message,
            )
    return SafetyAssessment(
        flagged=False,
        message="No explicit safety-policy violation detected in the draft.",
    )
