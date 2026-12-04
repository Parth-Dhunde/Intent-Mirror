"""Generate a 200-record seed evaluation dataset.

This is a *seed*, not a validated benchmark. The intended meanings are authored
labels for the synthetic scenario; they are not claims about a real sender. Use
the file in `backend/data/eval_seed.jsonl` for human labeling and regression
checks, then replace or extend it with consented, domain-reviewed examples.

Usage:
    python scripts/seed_eval_dataset.py
    python scripts/seed_eval_dataset.py --count 200 --out data/eval_seed.jsonl
"""

from __future__ import annotations

import argparse
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

Domain = Literal["workplace", "support", "personal"]
Risk = Literal["low", "medium", "high"]
Ambiguity = Literal[
    "tone",
    "scope",
    "deadline",
    "blame",
    "sarcasm",
    "missing_referent",
    "cultural_idiom",
    "passive_aggression",
    "over_brevity",
    "none",
]


@dataclass(frozen=True)
class Seed:
    seed_id: str
    domain: Domain
    message: str
    intended_meaning: str
    ambiguity_type: Ambiguity
    expected_risk: Risk
    notes: str


@dataclass(frozen=True)
class ContextVariant:
    name: str
    messages: tuple[tuple[str, str], ...]


SEEDS: tuple[Seed, ...] = (
    Seed("w01", "workplace", "Fine. Do whatever you want.", "The sender may genuinely allow the decision, or may be frustrated and withdrawing. This is deliberately ambiguous.", "tone", "high", "Canonical example. Intent must be captured before rewriting."),
    Seed("w02", "workplace", "Per my last email, this still isn't done.", "The sender wants the task completed and is frustrated that it is late.", "blame", "high", "The phrase can be read as a factual follow-up or as criticism."),
    Seed("w03", "workplace", "Can you handle this?", "The sender is asking the recipient to take ownership of an unnamed task.", "missing_referent", "medium", "The referent of 'this' depends on context."),
    Seed("w04", "workplace", "I need the numbers ASAP.", "The sender needs the figures urgently, but the deadline and scope are unstated.", "deadline", "high", "Urgency without a concrete time or deliverable."),
    Seed("w05", "workplace", "Great work, as always.", "The sender may be offering genuine praise or making a sarcastic comment.", "sarcasm", "medium", "Tone depends heavily on prior context."),
    Seed("w06", "workplace", "This isn't what I asked for.", "The deliverable does not match the sender's expectation; the sender wants a revision.", "blame", "high", "Can be read as a correction or a personal criticism."),
    Seed("w07", "workplace", "Let's circle back on the deck.", "The sender wants to discuss the presentation later.", "cultural_idiom", "low", "The idiom may be opaque to some readers."),
    Seed("w08", "workplace", "No need to include me.", "The sender may be declining involvement or withdrawing after frustration.", "passive_aggression", "high", "The literal reading and the withdrawn reading are both plausible."),
    Seed("w09", "workplace", "Please review the attached doc by Thursday.", "The sender wants a review completed by Thursday.", "none", "low", "Specific request and deadline should trigger the low-risk path."),
    Seed("w10", "workplace", "I'm disappointed with the outcome.", "The sender is unhappy with the result and may want to discuss it.", "tone", "medium", "Emotional content without a stated request."),
    Seed("w11", "workplace", "Can we talk?", "The sender wants a conversation, but the topic and urgency are unstated.", "tone", "high", "Short and open-ended; context is essential."),
    Seed("w12", "workplace", "Send the final version.", "The sender is asking for the completed file, but the channel and timing are unstated.", "scope", "medium", "The object is clear but the operational details are not."),
    Seed("w13", "workplace", "I thought you were handling this.", "The sender believed the recipient owned the task and is surprised it is unfinished.", "blame", "medium", "Can sound like a factual assumption or an accusation."),
    Seed("w14", "workplace", "We need to move fast on this.", "The sender wants to accelerate the work; the reason and deadline are unstated.", "deadline", "medium", "Urgency is clear, specifics are not."),
    Seed("w15", "workplace", "Okay.", "The sender may be agreeing, acknowledging, or disengaging.", "over_brevity", "high", "Single-word reply with no context."),
    Seed("w16", "workplace", "Just following up.", "The sender wants an update without appearing impatient.", "tone", "medium", "The word 'just' softens a possible pressure signal."),
    Seed("w17", "workplace", "Maybe we can revisit the timeline.", "The sender wants to reopen the schedule discussion.", "scope", "medium", "The proposal is clear but the desired change is not."),
    Seed("w18", "workplace", "I'll take care of it.", "The sender is volunteering to own the task.", "none", "low", "Clear ownership statement."),
    Seed("w19", "workplace", "Are we aligned on the launch date?", "The sender wants to confirm shared understanding of the date.", "scope", "low", "The question is clear; the answer may depend on context."),
    Seed("w20", "workplace", "Do you have a minute?", "The sender wants a short conversation, possibly about something sensitive.", "tone", "medium", "The topic is unstated."),
    Seed("s01", "support", "We're looking into it.", "The support agent is investigating, but no timeline or next step is provided.", "scope", "medium", "Customers may hear a brush-off when no next step is given."),
    Seed("s02", "support", "That's not our policy.", "The request is being denied under a policy.", "tone", "high", "Policy language without explanation can feel dismissive."),
    Seed("s03", "support", "Your refund is being processed.", "A refund is underway; timing is not stated.", "deadline", "medium", "The customer may need a concrete time window."),
    Seed("s04", "support", "We can't do anything else.", "Support has reached the limit of available remedies.", "tone", "high", "The closure can sound final and unhelpful."),
    Seed("s05", "support", "Please restart your device.", "Support is suggesting a troubleshooting step.", "none", "low", "Clear instruction, though the reason is unstated."),
    Seed("s06", "support", "As stated in the terms and conditions, the deadline has passed.", "The request is denied because a deadline passed.", "tone", "medium", "The citation may feel bureaucratic rather than helpful."),
    Seed("s07", "support", "We apologize for the inconvenience.", "The company is acknowledging an inconvenience without accepting specific responsibility.", "tone", "medium", "Ritual apology can sound hollow without a remedy."),
    Seed("s08", "support", "Your issue has been escalated.", "The case has moved to a higher support tier; timing is unclear.", "deadline", "medium", "The customer may expect a faster response than promised."),
    Seed("s09", "support", "It should work now.", "Support believes the issue is resolved.", "tone", "medium", "The hedge 'should' leaves uncertainty."),
    Seed("s10", "support", "Unfortunately, your request was denied.", "The request is denied; the reason and appeal path are unstated.", "tone", "medium", "A denial without a next step can feel final."),
    Seed("s11", "support", "We need more information.", "Support needs additional details before proceeding.", "scope", "medium", "The request is unclear about which information is needed."),
    Seed("s12", "support", "Thanks for your patience.", "The company is thanking the customer for waiting.", "none", "low", "Politeness phrase; meaning is clear."),
    Seed("s13", "support", "This is a known issue.", "The issue is recognized, but the customer is not told what happens next.", "scope", "medium", "Recognition without a remedy can feel dismissive."),
    Seed("s14", "support", "We've closed your ticket.", "The ticket is closed; the resolution status is unstated.", "tone", "high", "Closure can be read as a resolution or as a refusal to continue."),
    Seed("s15", "support", "Could you send a screenshot?", "Support is asking for a screenshot to diagnose the issue.", "none", "low", "Clear request."),
    Seed("p01", "personal", "I'm fine.", "The sender may be fine or may be upset and not want to discuss it.", "tone", "high", "Classic ambiguous emotional shorthand."),
    Seed("p02", "personal", "We need to talk.", "The sender wants a conversation, possibly about a serious issue.", "tone", "high", "The topic is deliberately unstated."),
    Seed("p03", "personal", "It's not a big deal.", "The sender may be minimizing a problem or genuinely considering it minor.", "tone", "medium", "Minimizing language can hide hurt or end a discussion."),
    Seed("p04", "personal", "I'm not mad.", "The sender may be calm or may be upset while denying it.", "tone", "high", "Denial of emotion is not evidence either way."),
    Seed("p05", "personal", "Maybe later.", "The sender is postponing, possibly without wanting to commit to a time.", "over_brevity", "medium", "The phrase can be genuine or avoidant."),
    Seed("p06", "personal", "I just need some space.", "The sender is asking for distance, but the duration and meaning are unstated.", "scope", "medium", "Need for space is clear; the boundary is not."),
    Seed("p07", "personal", "You never listen.", "The sender feels unheard and is criticizing the recipient's behavior.", "blame", "high", "Absolute language increases defensiveness."),
    Seed("p08", "personal", "I'm sorry you feel that way.", "The sender may be apologizing or deflecting responsibility for the recipient's feelings.", "passive_aggression", "high", "The phrase can sound like an apology while locating the problem in the recipient."),
    Seed("p09", "personal", "I don't know what you want from me.", "The sender feels unable to meet an unclear expectation.", "tone", "high", "Can be read as confused, defensive, or withdrawing."),
    Seed("p10", "personal", "Can we talk about last night?", "The sender wants to discuss a recent event; the tone is uncertain.", "tone", "medium", "The referent is shared context, but the emotional stakes are unclear."),
    Seed("p11", "personal", "I'm proud of you.", "The sender is expressing pride.", "none", "low", "Clear positive message."),
    Seed("p12", "personal", "I need you to be honest with me.", "The sender wants a direct answer and may suspect withholding.", "scope", "medium", "The request is clear but the topic is not."),
    Seed("p13", "personal", "Whatever.", "The sender may be conceding, dismissing, or withdrawing.", "over_brevity", "high", "Single-word response with several plausible readings."),
    Seed("p14", "personal", "It's fine, really.", "The sender may be reassuring the recipient or suppressing frustration.", "tone", "high", "The intensifier 'really' can signal either reassurance or protest."),
    Seed("p15", "personal", "I'm busy.", "The sender may be unavailable now or avoiding the conversation.", "tone", "medium", "The reason and duration are unstated."),
    Seed("p16", "personal", "You should know by now.", "The sender is frustrated that the recipient has not understood an expectation.", "blame", "high", "The expectation itself is unstated."),
    Seed("p17", "personal", "I'm here if you need me.", "The sender is offering support without demanding a response.", "none", "low", "Clear supportive statement."),
    Seed("p18", "personal", "I didn't mean it like that.", "The sender is clarifying that their earlier message was misread.", "tone", "medium", "The intended meaning is still unstated."),
    Seed("p19", "personal", "Do what you want.", "The sender may be granting autonomy or withdrawing from a disagreement.", "tone", "high", "Literal and resigned readings are both plausible."),
    Seed("p20", "personal", "I need a little time.", "The sender is asking for time before responding or deciding.", "scope", "medium", "The duration and topic are unstated."),
)

VARIANTS: dict[Domain, tuple[ContextVariant, ...]] = {
    "workplace": (
        ContextVariant("none", ()),
        ContextVariant(
            "brief_check_in",
            (("recipient", "Can you send me a quick update on this?"),),
        ),
        ContextVariant(
            "prior_delay",
            (
                ("sender", "I asked about this yesterday."),
                ("recipient", "I know. I'm still working on it."),
            ),
        ),
        ContextVariant(
            "deadline_pressure",
            (
                ("recipient", "The deadline is still Friday."),
                ("sender", "I know."),
                ("recipient", "Then what do you need from me?"),
            ),
        ),
        ContextVariant(
            "prior_disagreement",
            (
                ("recipient", "I thought we already agreed on the plan."),
                ("sender", "We did, but something changed."),
            ),
        ),
    ),
    "support": (
        ContextVariant("none", ()),
        ContextVariant(
            "already_tried",
            (("recipient", "I've already tried restarting it twice."),),
        ),
        ContextVariant(
            "long_delay",
            (
                ("sender", "I understand this is frustrating."),
                ("recipient", "It's been three days."),
            ),
        ),
        ContextVariant(
            "information_offer",
            (("recipient", "What information do you need from me?"),),
        ),
        ContextVariant(
            "repeat_contact",
            (("recipient", "This is the second time I've asked."),),
        ),
    ),
    "personal": (
        ContextVariant("none", ()),
        ContextVariant(
            "reassurance_check",
            (("recipient", "Are we okay?"),),
        ),
        ContextVariant(
            "misunderstanding",
            (
                ("sender", "I didn't mean it like that."),
                ("recipient", "That's not how it felt."),
            ),
        ),
        ContextVariant(
            "invitation_to_talk",
            (("recipient", "Can we talk about last night?"),),
        ),
        ContextVariant(
            "pursuit_distance",
            (
                ("sender", "I need a little time."),
                ("recipient", "You always do this."),
            ),
        ),
    ),
}


def _context_records(
    seed: Seed,
    variant: ContextVariant,
    index: int,
) -> list[dict[str, object]]:
    records: list[dict[str, object]] = []
    for position, (role, content) in enumerate(variant.messages, start=1):
        records.append(
            {
                "id": f"ctx_{seed.seed_id}_{index:03d}_{position}",
                "role": role,
                "content": content,
                "include": True,
            }
        )
    return records


def generate_records(count: int = 200) -> list[dict[str, object]]:
    """Build deterministic records; context variants create 5 scenarios per seed."""
    records: list[dict[str, object]] = []
    index = 0
    # Iterate variants in the outer loop so the dataset is balanced across context types.
    for variant_index in range(5):
        for seed in SEEDS:
            if len(records) >= count:
                return records
            variants = VARIANTS[seed.domain]
            variant = variants[variant_index % len(variants)]
            records.append(
                {
                    "id": f"eval_{len(records) + 1:03d}",
                    "seed_id": seed.seed_id,
                    "domain": seed.domain,
                    "message": seed.message,
                    "context": _context_records(seed, variant, index),
                    "context_variant": variant.name,
                    "intended_meaning": seed.intended_meaning,
                    "ambiguity_type": seed.ambiguity_type,
                    "expected_risk": seed.expected_risk,
                    "notes": seed.notes,
                    "labels": {
                        "interpretation_plausibility": None,
                        "interpretation_coverage": None,
                        "meaning_preservation": None,
                        "clarity_improvement": None,
                    },
                }
            )
            index += 1
    return records


def write_jsonl(records: list[dict[str, object]], output: Path) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("w", encoding="utf-8") as handle:
        for record in records:
            handle.write(json.dumps(record, ensure_ascii=False) + "\n")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--count", type=int, default=200, help="Number of records to generate.")
    parser.add_argument(
        "--out",
        type=Path,
        default=Path(__file__).resolve().parent.parent / "data" / "eval_seed.jsonl",
        help="Output JSONL path.",
    )
    args = parser.parse_args()
    if args.count < 1:
        raise SystemExit("--count must be at least 1")

    records = generate_records(args.count)
    write_jsonl(records, args.out)
    by_domain: dict[str, int] = {}
    for record in records:
        domain = str(record["domain"])
        by_domain[domain] = by_domain.get(domain, 0) + 1
    print(f"Wrote {len(records)} records to {args.out}")
    print("By domain:", ", ".join(f"{key}={value}" for key, value in sorted(by_domain.items())))


if __name__ == "__main__":
    main()
