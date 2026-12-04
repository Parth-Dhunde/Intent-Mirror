import type { ReactNode } from "react";
import type { RiskAssessment, SafetyAssessment } from "../lib/types";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Info,
  MessageSquare,
  MirrorMark,
  Refresh,
  Shield,
  Sparkle,
} from "./Icons";
import { Badge, Button, Card } from "./ui";

export function IdleState({ onExample }: { onExample: () => void }) {
  return (
    <Card className="relative overflow-hidden animate-fade-up">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(520px 260px at 82% 8%, rgba(84,70,214,0.12), transparent 70%), radial-gradient(420px 220px at 8% 100%, rgba(22,107,80,0.08), transparent 72%)",
        }}
        aria-hidden="true"
      />
      <div className="relative panel-pad sm:p-8">
        <div className="flex items-start gap-4">
          <MirrorMark className="h-12 w-12 shrink-0" />
          <div>
            <p className="eyebrow">A communication debugger</p>
            <h2 className="mt-1 max-w-xl font-display text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-[1.75rem]">
              Most messages are read before they are understood.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
              IntentMirror shows the plausible readings a message can create, then
              helps you rewrite it only after you confirm what you actually meant.
            </p>
          </div>
        </div>

        <ol className="mt-7 grid gap-3 sm:grid-cols-3">
          {[
            {
              title: "See the readings",
              body: "Likelihood-ranked interpretations with exact quoted evidence — not mind-reading.",
              icon: <MessageSquare className="h-4 w-4" />,
            },
            {
              title: "Confirm your intent",
              body: "Pick what you meant, or write it yourself. This is the anchor for every rewrite.",
              icon: <Check className="h-4 w-4" />,
            },
            {
              title: "Keep the meaning",
              body: "Independent verification flags new claims, promises, requests, or emotions.",
              icon: <Shield className="h-4 w-4" />,
            },
          ].map((step, index) => (
            <li
              key={step.title}
              className="rounded-2xl border border-line bg-surface/80 p-4"
            >
              <div className="flex items-center gap-2 text-accent-strong">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent-soft">
                  {step.icon}
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em]">
                  Step {index + 1}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-ink">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{step.body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface-2/70 px-4 py-3">
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
              Classic example
            </span>
            <q className="truncate font-display text-sm italic text-ink">
              Fine. Do whatever you want.
            </q>
          </div>
          <Button size="sm" variant="secondary" onClick={onExample}>
            Load it
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Phase 1 works on visible text alone. Context comparison and reader
          simulation are exploratory previews, not measurements of real people.
        </p>
      </div>
    </Card>
  );
}

export function AnalysisSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Analyzing the message</span>
      <Card className="panel-pad">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent">
            <Sparkle className="h-4 w-4 animate-pulse" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">
              Reading the message from several angles
            </p>
            <p className="text-xs text-muted">
              Finding evidence, ambiguity markers, and plausible interpretations…
            </p>
          </div>
        </div>
        <div className="mt-5 space-y-2.5">
          <div className="h-3 w-2/5 animate-pulse rounded-full bg-surface-2" />
          <div className="h-3 w-4/5 animate-pulse rounded-full bg-surface-2" />
          <div className="h-3 w-3/5 animate-pulse rounded-full bg-surface-2" />
        </div>
      </Card>
      <div className="grid gap-3 md:grid-cols-2">
        {[0, 1, 2].map((item) => (
          <Card key={item} className="panel-pad">
            <div className="h-5 w-24 animate-pulse rounded-full bg-surface-2" />
            <div className="mt-4 h-4 w-3/4 animate-pulse rounded-full bg-surface-2" />
            <div className="mt-2 h-3 w-full animate-pulse rounded-full bg-surface-2" />
            <div className="mt-2 h-3 w-5/6 animate-pulse rounded-full bg-surface-2" />
          </Card>
        ))}
      </div>
    </div>
  );
}

export function SafetyPanel({ safety }: { safety: SafetyAssessment }) {
  return (
    <Card className="overflow-hidden border-danger/25 animate-fade-up">
      <div className="border-b border-danger/15 bg-danger-soft/70 px-5 py-4">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-danger/10 text-danger">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold tracking-tight text-danger">
                This message can’t be optimized here
              </h2>
              {safety.category ? (
                <Badge tone="danger">{safety.category.replace(/_/g, " ")}</Badge>
              ) : null}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              {safety.message}
            </p>
          </div>
        </div>
      </div>
      <div className="space-y-3 p-5">
        <p className="text-sm leading-relaxed text-ink-soft">{safety.policy}</p>
        <div className="rounded-xl border border-line bg-surface-2/60 p-3 text-xs leading-relaxed text-muted">
          No interpretations, rewrites, or persuasion tactics are generated for
          messages that appear to involve harassment, threats, coercion,
          manipulation, or self-harm. You can revise the message and analyze again.
        </div>
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
          <Shield className="mt-0.5 h-4 w-4 shrink-0" />
          If someone is in immediate danger, contact local emergency services or a
          trusted person rather than relying on this tool.
        </p>
      </div>
    </Card>
  );
}

export function LowRiskPanel({
  risk,
  onForce,
  loading,
}: {
  risk: RiskAssessment;
  onForce: () => void;
  loading: boolean;
}) {
  return (
    <Card className="panel-pad animate-fade-up">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mint-soft text-mint">
          <Check className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold tracking-tight text-ink">
              This message looks clear
            </h2>
            <Badge tone="mint">Risk {risk.score}/100</Badge>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            {risk.rationale}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            IntentMirror skips full analysis on low-risk text so it doesn’t invent
            ambiguity that isn’t there. You can still ask for a deeper read.
          </p>
          <Button
            className="mt-4"
            variant="secondary"
            size="sm"
            onClick={onForce}
            loading={loading}
          >
            <Sparkle className="h-3.5 w-3.5" />
            Analyze anyway
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function StaleBanner({ onRerun }: { onRerun: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber/25 bg-amber-soft px-4 py-3 text-xs text-amber">
      <Refresh className="h-4 w-4 shrink-0" />
      <span className="flex-1">
        Your draft or context changed. The reading below describes the previous
        version.
      </span>
      <Button size="sm" variant="secondary" onClick={onRerun}>
        Re-analyze
      </Button>
    </div>
  );
}

export function Caveat({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "amber" | "mint";
}) {
  return (
    <div
      className={
        tone === "amber"
          ? "flex items-start gap-2 rounded-xl border border-amber/20 bg-amber-soft/60 px-3 py-2 text-xs leading-relaxed text-amber"
          : tone === "mint"
            ? "flex items-start gap-2 rounded-xl border border-mint/20 bg-mint-soft/60 px-3 py-2 text-xs leading-relaxed text-mint"
            : "flex items-start gap-2 rounded-xl border border-line bg-surface-2/70 px-3 py-2 text-xs leading-relaxed text-muted"
      }
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <Card className="panel-pad text-center">
      <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-surface-2 text-ink-soft">
        {icon}
      </span>
      <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-ink">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">
        {body}
      </p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </Card>
  );
}
