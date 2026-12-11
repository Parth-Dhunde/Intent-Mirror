import type { AnalyzeResponse } from "../lib/types";
import { likelihoodMeta, roleLabels, shiftMeta } from "../lib/format";
import { ArrowRight, Split } from "./Icons";
import { Badge, Card, IconTile } from "./ui";
import { Caveat, EmptyState } from "./States";

export function ComparisonPanel({ analysis }: { analysis: AnalyzeResponse }) {
  const comparison = analysis.context_comparison;
  const context = analysis.context_used;

  if (!comparison) {
    return (
      <EmptyState
        icon={<Split className="h-5 w-5" />}
        title={
          context.length
            ? "No comparison in this analysis"
            : "Add context to compare readings"
        }
        body={
          context.length
            ? "Run the analysis again with context comparison enabled to see whether the earlier messages change the reading."
            : "Paste the message before this one in the left panel, then analyze. The comparison shows what shifts when the reader can see the prior exchange."
        }
      />
    );
  }

  const shift = shiftMeta[comparison.shift];
  const drivingMessages = comparison.driving_message_ids
    .map((id) => context.find((message) => message.id === id))
    .filter((message): message is NonNullable<typeof message> => Boolean(message));

  return (
    <div className="space-y-4">
      <Card className="panel-pad">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <IconTile>
              <Split className="h-5 w-5" />
            </IconTile>
            <div>
              <div className="flex items-center gap-2">
                <p className="eyebrow">Context comparison</p>
                <Badge tone="outline">Preview</Badge>
              </div>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
                Does the earlier exchange change it?
              </h2>
            </div>
          </div>
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <Badge tone={shift.tone} dot>
              {shift.label}
            </Badge>
            <span className="text-[11px] text-muted">
              {likelihoodMeta[comparison.confidence].label}
            </span>
          </div>
        </div>

        <div className="relative mt-5 grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-surface-2/60 p-4">
            <p className="kicker">Without prior context</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {comparison.without_context_summary}
            </p>
          </div>
          <span
            className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface text-muted shadow-card md:grid"
            aria-hidden="true"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
          <div className="rounded-2xl border border-accent/30 bg-accent-soft p-4">
            <p className="kicker text-accent-strong">With prior context</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {comparison.with_context_summary}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-line bg-surface-2/50 p-4">
          <Split className="mt-0.5 h-4 w-4 shrink-0 text-accent-strong" />
          <div>
            <p className="kicker">What shifts</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              {comparison.delta}
            </p>
          </div>
        </div>
      </Card>

      <Card className="panel-pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold tracking-tight text-ink">
            Messages driving the shift
          </h3>
          <Badge tone="outline">
            <span className="font-mono">
              {drivingMessages.length}/{context.length}
            </span>{" "}
            context messages
          </Badge>
        </div>

        {drivingMessages.length ? (
          <ul className="mt-3 space-y-2">
            {drivingMessages.map((message) => (
              <li
                key={message.id}
                className="rounded-xl border border-line border-l-2 border-l-accent bg-surface-2/50 p-3"
              >
                <p className="kicker text-accent-strong">
                  {roleLabels[message.role]}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">
                  {message.content}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-muted">
            No single prior message drives the shift. The combination of timing,
            relationship, and wording may matter more.
          </p>
        )}
      </Card>

      <Caveat tone="amber">{comparison.caveat}</Caveat>
    </div>
  );
}
