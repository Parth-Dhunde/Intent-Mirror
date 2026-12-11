import { motion } from "motion/react";
import type {
  AnalyzeResponse,
  ClarificationQuestion,
  Interpretation,
} from "../lib/types";
import { ambiguityLabels, likelihoodMeta } from "../lib/format";
import { buildHighlightRanges, segmentText } from "../lib/highlight";
import { staggerContainer, staggerItem } from "../lib/motion";
import { Quote, Sparkle } from "./Icons";
import { Badge, Card, CopyButton, IconTile, StepMeter, Tooltip } from "./ui";
import { Caveat } from "./States";

function SourceText({ text, quotes }: { text: string; quotes: string[] }) {
  const ranges = buildHighlightRanges(text, quotes);
  const segments = segmentText(text, ranges);

  return (
    <blockquote className="mt-4 whitespace-pre-wrap rounded-xl border border-line bg-surface-2/60 px-4 py-3.5 text-[15px] leading-relaxed text-ink">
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

  return (
    <motion.article
      variants={staggerItem}
      className="group flex flex-col rounded-2xl border border-line bg-surface p-4 shadow-card transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-lift sm:p-5"
      aria-labelledby={`interpretation-${interpretation.id}-title`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] font-medium text-muted">
          Reading {String(index + 1).padStart(2, "0")}
        </span>
        <div className="flex items-center gap-2">
          <StepMeter
            steps={3}
            filled={likelihood.rank}
            barClassName={likelihood.bar}
            label={likelihood.label}
            delay={0.15 + index * 0.05}
          />
          <Badge tone={likelihood.tone}>{likelihood.label}</Badge>
        </div>
      </div>

      <h3
        id={`interpretation-${interpretation.id}-title`}
        className="mt-3 text-[17px] font-semibold leading-snug tracking-tight text-ink"
      >
        {interpretation.label}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
        {interpretation.explanation}
      </p>

      <div className="mt-4">
        <p className="kicker">Visible evidence</p>
        <ul className="mt-1.5 space-y-1.5">
          {interpretation.evidence.map((quote) => (
            <li
              key={quote}
              className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft"
            >
              <Quote className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
              <q className="italic">{quote}</q>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 rounded-xl border border-line bg-surface-2/60 px-3 py-2.5">
        <p className="kicker">Possible reader effect</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-soft">
          {interpretation.reader_impact}
        </p>
      </div>

      {interpretation.requires_context ? (
        <div className="mt-3">
          <Badge tone="outline">Context-dependent reading</Badge>
        </div>
      ) : null}
    </motion.article>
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
        <IconTile>
          <Sparkle className="h-4 w-4" />
        </IconTile>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold tracking-tight text-ink">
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
            className="rounded-xl border border-line bg-surface-2/50 p-3.5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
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
                className="shrink-0 self-start"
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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Draft under analysis</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
              How this may be read
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="accent">
              <span className="font-mono">{analysis.interpretations.length}</span>{" "}
              plausible readings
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
          <div className="mt-4 rounded-xl border border-line bg-surface-2/50 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="kicker">Primary ambiguity</span>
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
                  <li key={`${tag.type}-${tag.explanation}`}>
                    <Tooltip content={tag.explanation}>
                      <span
                        tabIndex={0}
                        className="focus-ring inline-flex cursor-help rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-ink-soft"
                      >
                        {ambiguityLabels[tag.type]}
                        <span className="ml-1 text-muted">· {tag.confidence}</span>
                      </span>
                    </Tooltip>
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
        <motion.div
          className="grid gap-3 md:grid-cols-2"
          variants={staggerContainer}
          initial="hidden"
          animate="show"
        >
          {analysis.interpretations.map((interpretation, index) => (
            <InterpretationCard
              key={interpretation.id}
              interpretation={interpretation}
              index={index}
            />
          ))}
        </motion.div>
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
