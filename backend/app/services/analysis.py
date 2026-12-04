"""Application services that orchestrate the chains.

The services contain no persistence. A request is processed in memory and the
response is returned; message content is never logged.
"""

from __future__ import annotations

import logging
from typing import Any

from app.chains.ambiguity import AmbiguityChain
from app.chains.clarification import ClarificationChain
from app.chains.comparison import ContextComparisonChain
from app.chains.intent import IntentChain
from app.chains.interpretations import (
    InterpretationChain,
    interpretations_as_json,
)
from app.chains.rewrite import RewriteChain
from app.chains.risk import RiskTriageChain
from app.chains.simulator import PERSONA_LABELS, SimulatorChain
from app.chains.verifier import VerifierChain
from app.config import Settings
from app.llm.wrapper import create_llm
from app.schemas import (
    AnalysisMeta,
    AnalyzeRequest,
    AnalyzeResponse,
    ClarificationQuestion,
    ContextMessage,
    PersonaSimulation,
    RedactionReport,
    RewriteMeta,
    RewriteRequest,
    RewriteResponse,
    RewriteResult,
    RiskAssessment,
    SimulationMeta,
    SimulationRequest,
    SimulationResponse,
    Verification,
    VerifyRequest,
    VerifyResponse,
    new_id,
)
from app.services.redaction import redact_context, redact_text, redaction_note
from app.services.safety import assess_safety
from app.services.text import build_diff

logger = logging.getLogger(__name__)


def _redact_messages(
    messages: list[ContextMessage],
    enabled: bool,
) -> tuple[list[ContextMessage], int]:
    if not enabled:
        return messages, 0
    return redact_context(messages)


def _pii_report(enabled: bool, count: int) -> RedactionReport:
    return RedactionReport(
        enabled=enabled,
        count=count,
        note=redaction_note(enabled, count),
    )


class AnalysisService:
    """Runs the interpretation pipeline with a risk gate."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.llm = create_llm(settings)
        fallback = settings.allow_heuristic_fallback
        self.risk_chain = RiskTriageChain(self.llm, fallback)
        self.ambiguity_chain = AmbiguityChain(self.llm, fallback)
        self.interpretation_chain = InterpretationChain(self.llm, fallback)
        self.intent_chain = IntentChain(self.llm, fallback)
        self.clarification_chain = ClarificationChain(self.llm, fallback)
        self.comparison_chain = ContextComparisonChain(self.llm, fallback)

    @property
    def provider_name(self) -> str:
        return getattr(self.llm, "provider_name", "heuristic") if self.llm else "heuristic"

    def analyze(self, request: AnalyzeRequest) -> AnalyzeResponse:
        request_id = new_id("req")
        safety = assess_safety(request.message)

        context, context_redactions = _redact_messages(request.context, request.redact_pii)
        message, message_redactions = (
            redact_text(request.message) if request.redact_pii else (request.message, 0)
        )
        pii = _pii_report(request.redact_pii, context_redactions + message_redactions)

        if safety.flagged:
            return AnalyzeResponse(
                request_id=request_id,
                message_used=message,
                context_used=context,
                pii=pii,
                safety=safety,
                risk=RiskAssessment(
                    level="high",
                    score=100,
                    rationale="The safety gate blocked analysis. The draft is not eligible for refinement.",
                    should_analyze=False,
                    triggers=["safety policy"],
                ),
                meta=AnalysisMeta(
                    provider=self.provider_name,
                    analysis_skipped=True,
                ),
            )

        included = [item for item in context if item.include]
        payload: dict[str, Any] = {
            "message": message,
            "context": included,
            "relationship_type": request.relationship_type,
        }
        risk = self.risk_chain.run(payload)

        if risk.level == "low" and not request.force_analysis:
            return AnalyzeResponse(
                request_id=request_id,
                message_used=message,
                context_used=context,
                pii=pii,
                safety=safety,
                risk=risk,
                meta=AnalysisMeta(
                    provider=self.provider_name,
                    analysis_skipped=True,
                ),
            )

        ambiguity = self.ambiguity_chain.run(payload)
        interpretation_set = self.interpretation_chain.run(payload)
        readings = interpretation_set.interpretations
        intent_set = self.intent_chain.run(
            {
                "message": message,
                "interpretations": readings,
                "interpretations_json": interpretations_as_json(readings),
            }
        )

        needs_clarification = any(reading.requires_context for reading in readings) and (
            not included or ambiguity.confidence == "low" or risk.level == "high"
        )
        clarifications: list[ClarificationQuestion] = []
        if needs_clarification:
            clarification_set = self.clarification_chain.run(
                {
                    "message": message,
                    "context": included,
                    "interpretations_json": interpretations_as_json(readings),
                }
            )
            clarifications = clarification_set.questions

        comparison = None
        if included and request.include_context_comparison:
            comparison = self.comparison_chain.run(
                {
                    "message": message,
                    "context": included,
                }
            )
            valid_ids = {item.id for item in included}
            comparison = comparison.model_copy(
                update={
                    "driving_message_ids": [
                        item_id
                        for item_id in comparison.driving_message_ids
                        if item_id in valid_ids
                    ]
                }
            )

        return AnalyzeResponse(
            request_id=request_id,
            message_used=message,
            context_used=context,
            pii=pii,
            safety=safety,
            risk=risk,
            ambiguity=ambiguity,
            interpretations=readings,
            intent_options=intent_set.options,
            clarification_questions=clarifications,
            context_comparison=comparison,
            meta=AnalysisMeta(
                provider=self.provider_name,
                analysis_skipped=False,
            ),
        )


class SimulationService:
    """Runs one simulated reader pass per selected persona."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.llm = create_llm(settings)
        self.chain = SimulatorChain(self.llm, settings.allow_heuristic_fallback)

    @property
    def provider_name(self) -> str:
        return getattr(self.llm, "provider_name", "heuristic") if self.llm else "heuristic"

    def simulate(self, request: SimulationRequest) -> SimulationResponse:
        request_id = new_id("req")
        safety = assess_safety(f"{request.message}\n{request.confirmed_intent or ''}")
        context, context_redactions = _redact_messages(request.context, request.redact_pii)
        message, message_redactions = (
            redact_text(request.message) if request.redact_pii else (request.message, 0)
        )
        pii = _pii_report(request.redact_pii, context_redactions + message_redactions)

        if safety.flagged:
            return SimulationResponse(
                request_id=request_id,
                message_used=message,
                pii=pii,
                safety=safety,
                meta=SimulationMeta(provider=self.provider_name),
            )

        included = [item for item in context if item.include]
        simulations: list[PersonaSimulation] = []
        for persona_id in list(dict.fromkeys(request.personas))[: self.settings.max_simulated_personas]:
            draft = self.chain.run(
                {
                    "message": message,
                    "context": included,
                    "relationship_type": request.relationship_type,
                    "persona_id": persona_id,
                    "confirmed_intent": request.confirmed_intent,
                }
            )
            simulations.append(
                PersonaSimulation(
                    persona_id=persona_id,
                    persona_label=PERSONA_LABELS[persona_id],
                    likely_reading=draft.likely_reading,
                    emotional_effect=draft.emotional_effect,
                    confidence=draft.confidence,
                    evidence=draft.evidence,
                    what_could_help=draft.what_could_help,
                    caveat=draft.caveat,
                )
            )

        return SimulationResponse(
            request_id=request_id,
            message_used=message,
            pii=pii,
            safety=safety,
            simulations=simulations,
            meta=SimulationMeta(provider=self.provider_name),
        )


class RewriteService:
    """Generates style variants and gates each one through the verifier."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.llm = create_llm(settings)
        fallback = settings.allow_heuristic_fallback
        self.rewrite_chain = RewriteChain(self.llm, fallback)
        self.verifier_chain = VerifierChain(self.llm, fallback)

    @property
    def provider_name(self) -> str:
        return getattr(self.llm, "provider_name", "heuristic") if self.llm else "heuristic"

    def rewrite(self, request: RewriteRequest) -> RewriteResponse:
        request_id = new_id("req")
        safety = assess_safety(f"{request.message}\n{request.confirmed_intent}")
        context, context_redactions = _redact_messages(request.context, request.redact_pii)
        message, message_redactions = (
            redact_text(request.message) if request.redact_pii else (request.message, 0)
        )
        pii = _pii_report(request.redact_pii, context_redactions + message_redactions)
        meta = RewriteMeta(provider=self.provider_name)

        if safety.flagged:
            return RewriteResponse(
                request_id=request_id,
                message_used=message,
                pii=pii,
                safety=safety,
                warnings=[safety.message],
                meta=meta,
            )

        included = [item for item in context if item.include]
        results: list[RewriteResult] = []
        warnings: list[str] = []
        attempts_allowed = max(1, self.settings.max_rewrite_attempts)

        for style in request.styles:
            draft = None
            verification = None
            attempts_used = 0
            feedback: list[str] = []

            for attempt in range(1, attempts_allowed + 1):
                attempts_used = attempt
                draft = self.rewrite_chain.run(
                    {
                        "message": message,
                        "context": included,
                        "relationship_type": request.relationship_type,
                        "confirmed_intent": request.confirmed_intent,
                        "style": style,
                        "feedback": feedback,
                    }
                )
                output_safety = assess_safety(draft.text)
                if output_safety.flagged:
                    draft = None
                    warnings.append(
                        "A generated rewrite was withheld because it triggered the safety gate."
                    )
                    break

                verification = self.verifier_chain.verify(
                    {
                        "message": message,
                        "rewrite": draft.text,
                        "confirmed_intent": request.confirmed_intent,
                        "style": style,
                    }
                )
                if verification.passed:
                    break
                feedback = verification.reasons

            if draft is None or verification is None:
                continue

            results.append(
                RewriteResult(
                    id=new_id("rw"),
                    style=style,
                    text=draft.text,
                    diff=build_diff(message, draft.text),
                    what_changed=draft.what_changed,
                    what_stayed_same=draft.what_stayed_same,
                    verification=verification,
                    attempts=attempts_used,
                )
            )

        if not results and not warnings:
            warnings.append("No rewrite could be produced for the selected styles.")

        return RewriteResponse(
            request_id=request_id,
            message_used=message,
            pii=pii,
            safety=safety,
            rewrites=results,
            warnings=warnings,
            meta=meta,
        )


class VerifyService:
    """Standalone verifier endpoint for callers that already have a rewrite."""

    def __init__(self, settings: Settings) -> None:
        self.llm = create_llm(settings)
        self.chain = VerifierChain(self.llm, settings.allow_heuristic_fallback)

    @property
    def provider_name(self) -> str:
        return getattr(self.llm, "provider_name", "heuristic") if self.llm else "heuristic"

    def verify(self, request: VerifyRequest) -> VerifyResponse:
        safety = assess_safety(f"{request.message}\n{request.rewrite}\n{request.confirmed_intent}")
        if safety.flagged:
            verification = Verification(
                passed=False,
                intent_match=False,
                added_claims=True,
                added_commitments=True,
                added_emotions=True,
                added_requests=True,
                tone_drift=True,
                reasons=[safety.message],
                confidence="high",
                method="safety",
            )
            return VerifyResponse(verification=verification, provider=self.provider_name)

        verification = self.chain.verify(
            {
                "message": request.message,
                "rewrite": request.rewrite,
                "confirmed_intent": request.confirmed_intent,
                "style": request.style,
            }
        )
        return VerifyResponse(verification=verification, provider=self.provider_name)
