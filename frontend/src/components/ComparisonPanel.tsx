import type { AnalyzeResponse } from "../lib/types";
import { likelihoodMeta, roleLabels, shiftMeta } from "../lib/format";
import { ArrowRight, Split } from "./Icons";
import { Badge, Card } from "./ui";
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
          <div>
            <div className="flex items-center gap-2">
              <p className="eyebrow">Context comparison</p>
              <Badge tone="outline">Preview</Badge>
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">
              Does the earlier exchange change it?
            </h2>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${shift.tone}`}>
              {shift.label}
            </span>
            <span className="text-[11px] text-muted">
              {likelihoodMeta[comparison.confidence].label}
            </span>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-surface-2/60 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
              Without prior context
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {comparison.without_context_summary}
            </p>
          </div>
          <div className="rounded-2xl border border-accent/20 bg-accent-soft/45 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-accent-strong">
              With prior context
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {comparison.with_context_summary}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-line bg-surface-2/50 p-4">
          <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
              What shifts
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              {comparison.delta}
            </p>
          </div>
        </div>
      </Card>

      <Card className="panel-pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold tracking-tight text-ink">
            Messages driving the shift
          </h3>
          <Badge tone="outline">
            {drivingMessages.length} of {context.length} context messages
          </Badge>
        </div>

        {drivingMessages.length ? (
          <ul className="mt-3 space-y-2">
            {drivingMessages.map((message) => (
              <li
                key={message.id}
                className="rounded-xl border border-line bg-surface-2/50 p-3"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.09em] text-accent-strong">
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
