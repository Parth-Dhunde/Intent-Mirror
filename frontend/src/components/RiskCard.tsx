import type { RiskAssessment } from "../lib/types";
import { riskMeta } from "../lib/format";
import { AnimatedBar, AnimatedNumber, Badge, Card, Disclosure, IconTile } from "./ui";
import { Shield } from "./Icons";

const riskTone = {
  low: "mint",
  medium: "amber",
  high: "danger",
} as const;

export function RiskCard({ risk }: { risk: RiskAssessment }) {
  const meta = riskMeta[risk.level];
  const tone = riskTone[risk.level];

  return (
    <Card className="panel-pad">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <IconTile tone={tone}>
            <Shield className="h-5 w-5" />
          </IconTile>
          <div>
            <p className="eyebrow">Ambiguity risk</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-ink">
                {meta.label}
              </h2>
              <Badge tone={tone} dot className="capitalize">
                {risk.level}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex items-baseline gap-1 font-mono text-ink">
          <AnimatedNumber
            value={risk.score}
            className="text-3xl font-semibold tabular-nums tracking-tight"
          />
          <span className="text-sm text-muted">/100</span>
        </div>
      </div>

      <AnimatedBar
        className="mt-4"
        value={risk.score}
        barClassName={meta.bar}
        aria-label="Ambiguity risk score"
      />

      <p className="mt-4 text-sm leading-relaxed text-ink-soft">{risk.rationale}</p>

      {risk.triggers.length ? (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Ambiguity triggers">
          {risk.triggers.map((trigger) => (
            <li
              key={trigger}
              className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-ink-soft"
            >
              {trigger}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-4">
        <Disclosure summary="How is this scored?">
          A transparent heuristic looks for markers like brevity, absolutes,
          passive voice, hedges, and missing specifics. It is not a judgment about
          you or the reader.
        </Disclosure>
      </div>
    </Card>
  );
}
