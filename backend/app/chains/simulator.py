"""Reader Simulator chain: one deliberately hypothetical persona at a time."""

from __future__ import annotations

import re
from typing import Any

from app.chains.base import StructuredChain
from app.prompts import simulator_prompt
from app.schemas import (
    ContextMessage,
    PersonaId,
    PersonaSimulationDraft,
)
from app.services.text import compact

PERSONA_LABELS: dict[PersonaId, str] = {
    "manager": "Manager",
    "peer": "Peer",
    "customer": "Customer",
    "anxious_reader": "Anxious reader",
    "non_native_english": "Non-native English speaker",
    "different_cultural_style": "Different cultural communication style",
}


class SimulatorChain(StructuredChain[PersonaSimulationDraft]):
    name = "reader_simulator"
    schema = PersonaSimulationDraft

    def build_prompt(self, payload: dict[str, Any]) -> tuple[str, str]:
        return simulator_prompt(
            message=payload["message"],
            context=payload["context"],
            relationship_type=payload["relationship_type"],
            persona_id=payload["persona_id"],
            confirmed_intent=payload.get("confirmed_intent"),
        )

    def fallback(self, payload: dict[str, Any]) -> PersonaSimulationDraft:
        message: str = payload["message"]
        persona_id: PersonaId = payload["persona_id"]
        context: list[ContextMessage] = payload["context"]
        lowered = message.lower()
        curt = bool(re.search(r"\b(fine|whatever|do what you want|up to you|ok\.?)\b", lowered))
        apology = "sorry" in lowered or "apolog" in lowered
        question = "?" in message
        deadline = bool(re.search(r"\b(asap|soon|deadline|by |end of day)\b", lowered))
        tension = any(
            re.search(r"\b(no|but|disagree|however|again|late|failed)\b", item.content, re.I)
            for item in context
            if item.include
        )
        quote = compact(message, 140)

        if persona_id == "manager":
            reading = (
                "This may read as a decision hand-off. The manager may focus on whether ownership, "
                "timing, and the next action are clear."
            )
            effect = "Mild uncertainty; they may ask who owns the next step."
            help_text = "Name the decision, the owner, and the next checkpoint explicitly."
        elif persona_id == "peer":
            reading = (
                "A peer may read this as a normal hand-off or as tension, especially if the last "
                "exchange was difficult." if curt else
                "A peer may read this as a routine update and focus on whether it changes their work."
            )
            effect = "Possible caution about tone or workload, depending on the prior exchange."
            help_text = "Add one line about what you need from them, if anything."
        elif persona_id == "customer":
            reading = (
                "A customer may focus on reassurance and a clear next step. Brevity can feel like "
                "a closed door when stakes are high."
                if curt else
                "A customer may read this as an update and look for confirmation of what happens next."
            )
            effect = "Uncertainty or concern if the message does not confirm the next step."
            help_text = "State the next step and when they can expect an update."
        elif persona_id == "anxious_reader":
            reading = (
                "An anxious reader may notice possible withdrawal or irritation in the short "
                "wording, even though the text does not establish that."
                if curt else
                "An anxious reader may look for hidden criticism or uncertainty in the tone."
            )
            effect = "Possible worry or over-reading of the tone."
            help_text = "Make the literal intent explicit so the reader does not have to infer it."
        elif persona_id == "non_native_english":
            reading = (
                "A fluent non-native speaker may take 'whatever' literally as permission and miss "
                "a possible sarcastic or resigned tone."
                if "whatever" in lowered else
                "A fluent non-native speaker may interpret idioms or short fragments more literally."
            )
            effect = "Possible misunderstanding of tone rather than of the literal words."
            help_text = "Replace idioms or fragments with a complete, explicit sentence."
        else:
            reading = (
                "A reader with a different directness norm may hear this as unusually blunt, or "
                "may miss an indirect signal that a native speaker would catch."
            )
            effect = "Possible discomfort about directness or uncertainty about the implied request."
            help_text = "Make the level of directness and the expected response explicit."

        if apology:
            reading += " The apology may be read as sincere, routine, or incomplete depending on prior context."
        if question:
            reading += " The question may be read as genuine, rhetorical, or challenging."
        if deadline:
            reading += " The timing language may be read as a firm deadline or a loose preference."
        if tension:
            reading += " The earlier messages may make a strained reading more available."

        return PersonaSimulationDraft(
            likely_reading=reading,
            emotional_effect=effect,
            confidence="medium" if (curt or tension) else "low",
            evidence=[quote],
            what_could_help=help_text,
        )
