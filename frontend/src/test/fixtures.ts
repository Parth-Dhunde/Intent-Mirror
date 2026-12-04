import type {
  AnalyzeResponse,
  RewriteResponse,
  SimulationResponse,
} from "../lib/types";

export const exampleContext = {
  id: "ctx_example_decision",
  role: "recipient" as const,
  content:
    "Hey, can we push the launch review to Monday? I know we agreed on Friday, but the QA pass is taking longer than expected.",
  include: true,
};

export const exampleAnalysis: AnalyzeResponse = {
  request_id: "req_analyze_1",
  message_used: "Fine. Do whatever you want.",
  context_used: [exampleContext],
  pii: {
    enabled: false,
    count: 0,
    note: "PII redaction is off.",
  },
  safety: {
    flagged: false,
    category: null,
    message: "No safety concern detected.",
    policy:
      "IntentMirror does not optimize messages for harassment, threats, coercion, deception, or manipulation.",
  },
  risk: {
    level: "high",
    score: 82,
    rationale:
      "A very short reply plus open-ended permission makes the emotional stance hard to pin down.",
    should_analyze: true,
    triggers: ["Ultra-short reply", "Open-ended permission", "No stated feeling"],
  },
  ambiguity: {
    primary_type: "tone",
    summary:
      "The words grant permission, but the clipped phrasing can also read as withdrawal or resentment.",
    confidence: "high",
    tags: [
      {
        type: "tone",
        confidence: "high",
        explanation: "The reply is much shorter than the prior message.",
      },
      {
        type: "scope",
        confidence: "medium",
        explanation: "“Whatever you want” leaves the decision entirely open.",
      },
    ],
  },
  interpretations: [
    {
      id: "interp_withdrawal",
      label: "Withdrawal under pressure",
      explanation:
        "The reply may read as stepping back from the decision while still feeling unhappy about it.",
      likelihood: "high",
      evidence: ["Fine.", "Do whatever you want."],
      reader_impact:
        "The other person may feel they have been handed the decision and left to guess at the tension.",
      requires_context: false,
    },
    {
      id: "interp_responsibility",
      label: "Handing over responsibility",
      explanation:
        "The message can read as asking the other person to own the choice and its consequences.",
      likelihood: "medium",
      evidence: ["Do whatever you want."],
      reader_impact:
        "A reader may hear an implicit “this is on you now,” which can feel heavier than intended.",
      requires_context: true,
    },
    {
      id: "interp_literal",
      label: "Literal permission",
      explanation:
        "Taken at face value, the message grants the reader freedom to choose without further objection.",
      likelihood: "low",
      evidence: ["Do whatever you want."],
      reader_impact:
        "A reader who takes words literally may see flexibility rather than frustration.",
      requires_context: true,
    },
  ],
  intent_options: [
    {
      id: "intent_withdraw",
      label: "I am frustrated and want to step back from this decision.",
      description: "You want space, not a fight.",
      interpretation_id: "interp_withdrawal",
    },
    {
      id: "intent_responsibility",
      label: "I want them to take responsibility for the decision.",
      description: "The choice should sit with them, not you.",
      interpretation_id: "interp_responsibility",
    },
    {
      id: "intent_okay",
      label: "I am genuinely okay with whatever they choose.",
      description: "There is no hidden objection.",
      interpretation_id: "interp_literal",
    },
  ],
  clarification_questions: [
    {
      id: "clarify_context",
      target: "sender",
      question: "What feeling do you want them to understand from this reply?",
      why: "Tone is the main ambiguity, and your private feeling is not visible in the text.",
    },
    {
      id: "clarify_recipient",
      target: "recipient",
      question: "Which decision does “whatever you want” refer to?",
      why: "Naming the decision would remove the missing referent.",
    },
  ],
  context_comparison: {
    without_context_summary:
      "Alone, the reply is extremely short and could read as irritation, resignation, or literal flexibility.",
    with_context_summary:
      "After a request to move a deadline, the reply can read as a frustrated concession rather than simple permission.",
    delta:
      "The context supplies a plausible cause for tension, making a resigned reading more salient than it would be in isolation.",
    driving_message_ids: ["ctx_example_decision"],
    shift: "more_ambiguous",
    confidence: "medium",
    caveat:
      "This comparison is a simulation based on visible text only. It cannot establish the sender's private intent or the recipient's actual reaction.",
  },
  meta: {
    provider: "mock",
    analysis_skipped: false,
    phase: "phase-1",
    generated_at: "2026-10-29T09:00:00Z",
    disclaimer:
      "Interpretations are plausible readings, not facts about what the sender means or how a real reader will respond.",
  },
};

const directVerification = {
  passed: true,
  intent_match: true,
  added_claims: false,
  added_commitments: false,
  added_emotions: false,
  added_requests: false,
  tone_drift: false,
  reasons: [],
  confidence: "high" as const,
  method: "heuristic" as const,
};

export const exampleRewrite: RewriteResponse = {
  request_id: "req_rewrite_1",
  message_used: "Fine. Do whatever you want.",
  pii: {
    enabled: false,
    count: 0,
    note: "PII redaction is off.",
  },
  safety: {
    flagged: false,
    category: null,
    message: "No safety concern detected.",
    policy:
      "IntentMirror does not optimize messages for harassment, threats, coercion, deception, or manipulation.",
  },
  rewrites: [
    {
      id: "rewrite_direct",
      style: "direct",
      text: "I'm frustrated, so I'm stepping back from this decision. I'd like you to make the call.",
      diff: {
        before: [
          { text: "Fine. Do whatever you want.", changed: true },
        ],
        after: [
          {
            text:
              "I'm frustrated, so I'm stepping back from this decision. I'd like you to make the call.",
            changed: true,
          },
        ],
      },
      what_changed: [
        "Named the frustration directly instead of implying it.",
        "Made the handoff of the decision explicit.",
      ],
      what_stayed_same: [
        "You still want them to decide.",
        "No new deadline or commitment was added.",
      ],
      verification: directVerification,
      attempts: 1,
    },
    {
      id: "rewrite_warm",
      style: "warm",
      text: "I'm feeling frustrated about this. I'd rather step back and let you make the call, and I want us to stay on good terms.",
      diff: {
        before: [{ text: "Fine. Do whatever you want.", changed: true }],
        after: [
          {
            text:
              "I'm feeling frustrated about this. I'd rather step back and let you make the call, and I want us to stay on good terms.",
            changed: true,
          },
        ],
      },
      what_changed: [
        "Added a relationship signal that matches your stated intent.",
        "Softened the handoff without adding a promise.",
      ],
      what_stayed_same: [
        "The frustration is still visible.",
        "They still own the decision.",
      ],
      verification: directVerification,
      attempts: 2,
    },
    {
      id: "rewrite_formal",
      style: "formal",
      text: "I am frustrated with this situation and would prefer to step back from the decision. Please proceed as you see fit.",
      diff: {
        before: [{ text: "Fine. Do whatever you want.", changed: true }],
        after: [
          {
            text:
              "I am frustrated with this situation and would prefer to step back from the decision. Please proceed as you see fit.",
            changed: true,
          },
        ],
      },
      what_changed: [
        "Raised the register while keeping the same stance.",
        "Removed the clipped opener.",
      ],
      what_stayed_same: [
        "The decision remains with the reader.",
        "No new facts were introduced.",
      ],
      verification: directVerification,
      attempts: 1,
    },
  ],
  warnings: [],
  meta: {
    provider: "mock",
    generated_at: "2026-10-29T09:01:00Z",
    disclaimer:
      "A rewrite is not verified unless the independent verifier confirms that it matches your stated intent and adds no new claims, commitments, requests, or emotions.",
  },
};

export const exampleSimulation: SimulationResponse = {
  request_id: "req_sim_1",
  message_used: "Fine. Do whatever you want.",
  pii: {
    enabled: false,
    count: 0,
    note: "PII redaction is off.",
  },
  safety: {
    flagged: false,
    category: null,
    message: "No safety concern detected.",
    policy:
      "IntentMirror does not optimize messages for harassment, threats, coercion, deception, or manipulation.",
  },
  simulations: [
    {
      persona_id: "manager",
      persona_label: "Manager",
      likely_reading:
        "They may read this as frustration with the decision and a request to own it themselves.",
      emotional_effect:
        "Mild concern about unresolved tension and unclear ownership.",
      confidence: "medium",
      evidence: ["Fine.", "Do whatever you want."],
      what_could_help:
        "Name the feeling and state explicitly that you want them to decide.",
      caveat:
        "This is a simulated reading from one persona, not a fact about any real person.",
    },
  ],
  meta: {
    provider: "mock",
    generated_at: "2026-10-29T09:02:00Z",
    simulation_notice:
      "Reader simulations are illustrative hypotheses. They are not measurements of a real person's reaction and must not be treated as facts.",
  },
};

export function createAnalysis(
  overrides: Partial<AnalyzeResponse> = {},
): AnalyzeResponse {
  return {
    ...exampleAnalysis,
    ...overrides,
  };
}
