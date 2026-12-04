"""Independent meaning-preservation verifier."""

from __future__ import annotations

import re
from typing import Any

from app.chains.base import StructuredChain
from app.prompts import verifier_prompt
from app.schemas import (
    RewriteStyle,
    RewriteVerificationDraft,
    Verification,
)
from app.services.text import new_numbers, overlap_ratio, words

EMOTION_WORDS = {
    "frustrated",
    "frustrating",
    "annoyed",
    "upset",
    "angry",
    "disappointed",
    "hurt",
    "sad",
    "anxious",
    "worried",
    "happy",
    "glad",
    "grateful",
    "appreciate",
    "appreciative",
    "sorry",
    "love",
    "hate",
    "exhausted",
    "overwhelmed",
    "embarrassed",
    "ashamed",
}

COMMITMENT_RE = re.compile(
    r"\b(?:i|we)\s+(?:promise|guarantee|commit|will|shall)\b"
    r"|\bby\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d)"
    r"|\bfrom now on\b|\basap\b|\bimmediately\b|\bdeadline\b",
    re.I,
)

REQUEST_RE = re.compile(
    r"\b(can you|could you|would you|please|let's|can we|could we|may we|"
    r"i need you to|i want you to|i'd like you to)\b",
    re.I,
)

CLAIM_RE = re.compile(r"\b(because|since|in order to|so that|the reason is)\b", re.I)


class VerifierChain(StructuredChain[RewriteVerificationDraft]):
    name = "meaning_preservation_verifier"
    schema = RewriteVerificationDraft

    def build_prompt(self, payload: dict[str, Any]) -> tuple[str, str]:
        return verifier_prompt(
            message=payload["message"],
            rewrite=payload["rewrite"],
            confirmed_intent=payload["confirmed_intent"],
            style=payload["style"],
        )

    def to_verification(
        self,
        draft: RewriteVerificationDraft,
        method: str,
    ) -> Verification:
        violations = any(
            [
                not draft.intent_match,
                draft.added_claims,
                draft.added_commitments,
                draft.added_emotions,
                draft.added_requests,
                draft.tone_drift,
            ]
        )
        reasons = list(draft.reasons)
        if violations and not reasons:
            reasons.append("The verifier could not confirm that the rewrite preserves meaning.")
        return Verification(
            passed=not violations,
            intent_match=draft.intent_match,
            added_claims=draft.added_claims,
            added_commitments=draft.added_commitments,
            added_emotions=draft.added_emotions,
            added_requests=draft.added_requests,
            tone_drift=draft.tone_drift,
            reasons=reasons[:8],
            confidence=draft.confidence,
            method=method,  # type: ignore[arg-type]
        )

    def verify(self, payload: dict[str, Any]) -> Verification:
        draft = self.run(payload)
        method = "llm" if self.llm is not None else "heuristic"
        return self.to_verification(draft, method)

    def fallback(self, payload: dict[str, Any]) -> RewriteVerificationDraft:
        original: str = payload["message"]
        rewrite: str = payload["rewrite"]
        intent: str = payload["confirmed_intent"]
        style: RewriteStyle = payload["style"]
        reference = f"{original}\n{intent}"
        lowered_intent = intent.lower()
        lowered_rewrite = rewrite.lower()
        lowered_reference = reference.lower()
        reasons: list[str] = []

        exact_intent = " ".join(intent.lower().split()) in " ".join(rewrite.lower().split())
        category_terms = {
            "talk": ("talk", "discuss", "speak", "conversation"),
            "frustrat": ("frustrat", "annoy", "upset", "angry"),
            "okay": ("okay", "fine", "comfortable", "happy"),
            "revisit": ("revisit", "later", "again", "after"),
            "apolog": ("sorry", "apolog"),
            "resign": ("resign", "given up", "give up", "stepping back", "stopped"),
            "permission": ("decide", "decision", "choose", "choice", "whatever"),
        }
        category_match = any(
            any(term in lowered_intent for term in group)
            and any(term in lowered_rewrite for term in group)
            for group in category_terms.values()
        )
        intent_match = exact_intent or overlap_ratio(intent, rewrite) >= 0.4 or category_match
        if not intent_match:
            reasons.append("The rewrite does not clearly express the confirmed intent.")

        added_numbers = new_numbers(rewrite, reference)
        added_claims = bool(added_numbers)
        if added_numbers:
            reasons.append("The rewrite introduces a number, date, or detail not present in the source.")

        if not added_claims:
            claim_matches = CLAIM_RE.findall(rewrite)
            added_claims = any(
                match.lower() not in lowered_reference for match in claim_matches
            )
            if added_claims:
                reasons.append("The rewrite adds an explanation or justification not present in the source.")

        commitment_matches = COMMITMENT_RE.findall(rewrite)
        added_commitments = any(
            match.lower() not in lowered_reference for match in commitment_matches
        )
        if added_commitments:
            reasons.append("The rewrite adds a promise, deadline, or future commitment.")

        rewrite_emotions = {word for word in words(rewrite) if word in EMOTION_WORDS}
        reference_emotions = {word for word in words(reference) if word in EMOTION_WORDS}
        added_emotions = bool(rewrite_emotions - reference_emotions)
        if added_emotions:
            reasons.append("The rewrite introduces an emotion or apology not present in the source or intent.")

        request_matches = REQUEST_RE.findall(rewrite)
        added_requests = False
        for match in request_matches:
            if match.lower() in lowered_reference:
                continue
            following = lowered_rewrite[lowered_rewrite.find(match.lower()) :]
            if any(term in following for term in ("revisit", "talk", "discuss")) and any(
                term in lowered_intent for term in ("revisit", "talk", "discuss", "later")
            ):
                continue
            added_requests = True
            break
        if added_requests:
            reasons.append("The rewrite adds a request or next step that was not confirmed.")

        tone_drift = False
        if style == "formal" and re.search(
            r"\b(whatever|yeah|gonna|wanna|ok|cool|stuff)\b|n't\b",
            rewrite,
            re.I,
        ):
            tone_drift = True
            reasons.append("The rewrite uses casual wording that does not match the formal style.")
        if style == "direct" and len(rewrite) > max(len(original) * 2.2, len(original) + 120):
            tone_drift = True
            reasons.append("The rewrite is substantially longer and less direct than requested.")

        return RewriteVerificationDraft(
            intent_match=intent_match,
            added_claims=added_claims,
            added_commitments=added_commitments,
            added_emotions=added_emotions,
            added_requests=added_requests,
            tone_drift=tone_drift,
            reasons=reasons[:8],
            confidence="medium" if intent_match else "low",
        )
