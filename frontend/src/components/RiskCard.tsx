import type { RiskAssessment } from "../lib/types";
import { riskMeta } from "../lib/format";
import { Badge, Card, Disclosure } from "./ui";
import { Shield } from "./Icons";

export function RiskCard({ risk }: { risk: RiskAssessment }) {
  const meta = riskMeta[risk.level];

  return (
    <Card className="panel-pad animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-9 w-9 place-items-center rounded-xl bg-surface-2 text-ink-soft">
            <Shield className="h-5 w-5" />
          </span>
          <div>
            <p className="eyebrow">Ambiguity risk</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold tracking-tight text-ink">
                {meta.label}
              </h2>
              <Badge tone={risk.level === "low" ? "mint" : risk.level === "medium" ? "amber" : "danger"}>
                {risk.score}/100
              </Badge>
            </div>
          </div>
        </div>
        <Disclosure summary="How is this scored?">
          A transparent heuristic looks for markers like brevity, absolutes,
          passive voice, hedges, and missing specifics. It is not a judgment about
          you or the reader.
        </Disclosure>
      </div>

      <div
        className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={risk.score}
        aria-label="Ambiguity risk score"
      >
        <div
          className={`h-full rounded-full ${meta.bar} transition-[width] duration-500`}
          style={{ width: `${Math.max(4, Math.min(100, risk.score))}%` }}
        />
      </div>

      <p className="mt-3 text-sm leading-relaxed text-ink-soft">{risk.rationale}</p>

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
    </Card>
  );
}
