import type {
  AnalyzeResponse,
  ClarificationQuestion,
  Interpretation,
} from "../lib/types";
import {
  ambiguityLabels,
  likelihoodMeta,
} from "../lib/format";
import { buildHighlightRanges, segmentText } from "../lib/highlight";
import { Quote, Sparkle } from "./Icons";
import { Badge, Card, CopyButton } from "./ui";
import { Caveat } from "./States";

function SourceText({ text, quotes }: { text: string; quotes: string[] }) {
  const ranges = buildHighlightRanges(text, quotes);
  const segments = segmentText(text, ranges);

  return (
    <blockquote className="mt-3 whitespace-pre-wrap rounded-xl border border-line bg-canvas/60 px-4 py-3.5 font-display text-[15px] leading-relaxed text-ink">
      {segments.map((segment, index) =>
        segment.highlighted ? (
          <mark key={index}>{segment.text}</mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </blockquote>
  );
}

function InterpretationCard({
  interpretation,
  index,
}: {
  interpretation: Interpretation;
  index: number;
}) {
  const likelihood = likelihoodMeta[interpretation.likelihood];
  const border =
    interpretation.likelihood === "high"
      ? "border-l-accent"
      : interpretation.likelihood === "medium"
        ? "border-l-amber"
        : "border-l-line-strong";

  return (
    <article
      className={`animate-fade-up rounded-2xl border border-l-4 border-line bg-surface p-4 shadow-card sm:p-5 ${border}`}
      style={{ animationDelay: `${Math.min(index, 4) * 45}ms` }}
      aria-labelledby={`interpretation-${interpretation.id}-title`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${likelihood.dot}`} aria-hidden="true" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Reading {index + 1}
          </span>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${likelihood.chip}`}
        >
          {likelihood.label}
        </span>
      </div>

      <h3
        id={`interpretation-${interpretation.id}-title`}
        className="mt-2.5 font-display text-lg font-semibold leading-snug tracking-tight text-ink"
      >
        {interpretation.label}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
        {interpretation.explanation}
      </p>

      <div className="mt-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
          Visible evidence
        </p>
        <ul className="mt-1.5 space-y-1.5">
          {interpretation.evidence.map((quote) => (
            <li
              key={quote}
              className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft"
            >
              <Quote className="mt-0.5 h-3 w-3 shrink-0 text-accent/70" />
              <q className="italic">{quote}</q>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3.5 rounded-xl bg-surface-2/80 px-3 py-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
          Possible reader effect
        </p>
        <p className="mt-1 text-xs leading-relaxed text-ink-soft">
          {interpretation.reader_impact}
        </p>
      </div>

      {interpretation.requires_context ? (
        <div className="mt-2.5">
          <Badge tone="outline">Context-dependent reading</Badge>
        </div>
      ) : null}
    </article>
  );
}

function ClarificationCard({
  questions,
}: {
  questions: ClarificationQuestion[];
}) {
  return (
    <Card className="panel-pad">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong">
          <Sparkle className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold tracking-tight text-ink">
            What would make this clearer?
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Two questions that would resolve the biggest unknowns. You don’t have
            to answer them here.
          </p>
        </div>
      </div>

      <ul className="mt-4 space-y-2.5">
        {questions.map((question) => (
          <li
            key={question.id}
            className="rounded-xl border border-line bg-surface-2/50 p-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Badge tone="outline">
                  {question.target === "sender" ? "Ask yourself" : "Ask them"}
                </Badge>
                <p className="mt-2 text-sm font-medium leading-relaxed text-ink">
                  {question.question}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {question.why}
                </p>
              </div>
              <CopyButton
                text={question.question}
                id={`clarify-${question.id}`}
                label="Copy question"
                variant="ghost"
                className="shrink-0"
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function InterpretationsPanel({ analysis }: { analysis: AnalyzeResponse }) {
  const allEvidence = analysis.interpretations.flatMap(
    (interpretation) => interpretation.evidence,
  );
  const hasContext = analysis.context_used.some((message) => message.include);
  const contextDependent = analysis.interpretations.some(
    (interpretation) => interpretation.requires_context,
  );

  return (
    <div className="space-y-4">
      <Card className="panel-pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="eyebrow">Draft under analysis</p>
            <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">
              How this may be read
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="accent">
              {analysis.interpretations.length} plausible readings
            </Badge>
            <CopyButton
              text={analysis.message_used}
              id="copy-draft"
              label="Copy draft"
              variant="ghost"
            />
          </div>
        </div>

        <SourceText text={analysis.message_used} quotes={allEvidence} />
        <p className="mt-2 text-[11px] text-muted">
          Highlighted phrases are the evidence quoted in the readings below.
        </p>

        {analysis.ambiguity ? (
          <div className="mt-4 rounded-xl border border-line bg-surface-2/60 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                Primary ambiguity
              </span>
              <Badge tone="accent">
                {ambiguityLabels[analysis.ambiguity.primary_type]}
              </Badge>
              <span className="text-[11px] text-muted">
                {likelihoodMeta[analysis.ambiguity.confidence].label}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {analysis.ambiguity.summary}
            </p>
            {analysis.ambiguity.tags.length ? (
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {analysis.ambiguity.tags.map((tag) => (
                  <li
                    key={`${tag.type}-${tag.explanation}`}
                    className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-ink-soft"
                    title={tag.explanation}
                  >
                    {ambiguityLabels[tag.type]}
                    <span className="ml-1 text-muted">
                      · {tag.confidence}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </Card>

      {!hasContext && contextDependent ? (
        <Caveat tone="amber">
          Some readings depend on what happened earlier. Add a prior message in the
          left panel and analyze again for a sharper comparison.
        </Caveat>
      ) : null}

      {analysis.interpretations.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {analysis.interpretations.map((interpretation, index) => (
            <InterpretationCard
              key={interpretation.id}
              interpretation={interpretation}
              index={index}
            />
          ))}
        </div>
      ) : (
        <Card className="panel-pad text-sm text-muted">
          No interpretations were returned. Adjust the draft or try again.
        </Card>
      )}

      {analysis.clarification_questions.length ? (
        <ClarificationCard questions={analysis.clarification_questions} />
      ) : null}

      <Caveat>{analysis.meta.disclaimer}</Caveat>
    </div>
  );
}
