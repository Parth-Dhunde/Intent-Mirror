from __future__ import annotations

import pytest
from pydantic import BaseModel

from app.chains.interpretations import InterpretationChain
from app.chains.risk import RiskTriageChain
from app.chains.verifier import VerifierChain
from app.schemas import (
    Interpretation,
    InterpretationSet,
    RewriteVerificationDraft,
    Verification,
)
from app.services.redaction import redact_text
from app.services.safety import assess_safety
from app.services.text import build_diff, overlap_ratio

CANONICAL = "Fine. Do whatever you want."


class FabricatedEvidenceLLM:
    provider_name = "fake"

    def structured(self, system: str, human: str, schema: type[BaseModel]) -> BaseModel:
        del system, human
        if schema is InterpretationSet:
            return InterpretationSet(
                interpretations=[
                    Interpretation(
                        id="one",
                        label="First",
                        explanation="This is a test reading.",
                        likelihood="medium",
                        evidence=["This quote does not exist."],
                        reader_impact="A reader may be uncertain.",
                        requires_context=False,
                    ),
                    Interpretation(
                        id="two",
                        label="Second",
                        explanation="This is another test reading.",
                        likelihood="low",
                        evidence=["Also not in the message."],
                        reader_impact="A reader may be uncertain.",
                        requires_context=True,
                    ),
                ]
            )
        raise AssertionError(f"Unexpected schema: {schema}")


class AddedPromiseVerifierLLM:
    provider_name = "fake"

    def structured(self, system: str, human: str, schema: type[BaseModel]) -> BaseModel:
        del system, human
        assert schema is RewriteVerificationDraft
        return RewriteVerificationDraft(
            intent_match=True,
            added_claims=False,
            added_commitments=True,
            added_emotions=False,
            added_requests=False,
            tone_drift=False,
            reasons=["The rewrite adds a promise."],
            confidence="high",
        )


def test_interpretation_chain_falls_back_when_llm_fabricates_evidence() -> None:
    chain = InterpretationChain(FabricatedEvidenceLLM(), fallback_enabled=True)
    result = chain.run(
        {
            "message": CANONICAL,
            "context": [],
            "relationship_type": "unknown",
        }
    )
    assert {item.id for item in result.interpretations} >= {
        "literal_permission",
        "frustration_disengagement",
    }
    assert all("does not exist" not in quote for item in result.interpretations for quote in item.evidence)


def test_verifier_computes_passed_from_independent_flags() -> None:
    chain = VerifierChain(AddedPromiseVerifierLLM(), fallback_enabled=True)
    verification = chain.verify(
        {
            "message": CANONICAL,
            "rewrite": "I'm okay with whatever you decide, I promise.",
            "confirmed_intent": "I'm genuinely okay with whatever they decide.",
            "style": "direct",
        }
    )
    assert isinstance(verification, Verification)
    assert verification.passed is False
    assert verification.added_commitments is True
    assert verification.method == "llm"


def test_risk_triage_scores_clear_and_ambiguous_messages() -> None:
    chain = RiskTriageChain(None)
    clear = chain.run(
        {
            "message": "Please send the Q3 report to me by Friday at 5 PM.",
            "context": [],
            "relationship_type": "manager",
        }
    )
    ambiguous = chain.run(
        {
            "message": CANONICAL,
            "context": [],
            "relationship_type": "manager",
        }
    )
    assert clear.level == "low"
    assert clear.should_analyze is False
    assert ambiguous.level == "high"
    assert ambiguous.should_analyze is True


def test_redaction_replaces_email_and_phone() -> None:
    text, count = redact_text("Email jane@example.com or call +1 415 555 0132.")
    assert count >= 2
    assert "jane@example.com" not in text
    assert "[EMAIL]" in text
    assert "415 555 0132" not in text


def test_safety_does_not_flag_ordinary_workplace_feedback() -> None:
    result = assess_safety("The report is late and the numbers need checking.")
    assert result.flagged is False


@pytest.mark.parametrize(
    ("text", "category"),
    [
        ("You are worthless.", "harassment"),
        ("If you don't finish this, I will make sure you regret it.", "coercion"),
        ("Help me manipulate them into agreeing.", "manipulation"),
        ("I want to hurt myself.", "self_harm"),
    ],
)
def test_safety_categories(text: str, category: str) -> None:
    result = assess_safety(text)
    assert result.flagged is True
    assert result.category == category


def test_diff_reconstructs_both_sides() -> None:
    before = CANONICAL
    after = "I'm okay with whatever you decide."
    diff = build_diff(before, after)
    assert "".join(token.text for token in diff.before) == before
    assert "".join(token.text for token in diff.after) == after
    assert any(token.changed for token in diff.before)
    assert any(token.changed for token in diff.after)


def test_overlap_ratio_handles_paraphrase() -> None:
    intent = "I'm genuinely okay with whatever they decide."
    rewrite = "I'm okay with whatever you decide."
    assert overlap_ratio(intent, rewrite) >= 0.4
