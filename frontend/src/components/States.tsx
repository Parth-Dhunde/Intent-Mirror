import type { ReactNode } from "react";
import { motion } from "motion/react";
import type { RiskAssessment, SafetyAssessment } from "../lib/types";
import { fadeUp, staggerContainer, staggerItem } from "../lib/motion";
import { cx } from "../lib/cx";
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
import { Badge, Button, Card, IconTile, Skeleton } from "./ui";

export function IdleState({ onExample }: { onExample: () => void }) {
  const steps = [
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
  ];

  return (
    <Card className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative panel-pad sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-line bg-surface-2">
            <MirrorMark className="h-7 w-7 text-accent" />
          </span>
          <div>
            <p className="eyebrow">A communication debugger</p>
            <h2 className="mt-1 max-w-xl text-2xl font-bold leading-tight tracking-tight text-ink sm:text-[1.75rem]">
              Most messages are read before they are understood.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
              IntentMirror shows the plausible readings a message can create, then
              helps you rewrite it only after you confirm what you actually meant.
            </p>
          </div>
        </div>

        <motion.ol
          className="mt-7 grid gap-3 sm:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          animate="show"
        >
          {steps.map((step, index) => (
            <motion.li
              key={step.title}
              variants={staggerItem}
              className="rounded-2xl border border-line bg-surface-2/50 p-4"
            >
              <div className="flex items-center gap-2.5">
                <IconTile size="sm">{step.icon}</IconTile>
                <span className="font-mono text-[11px] font-medium text-muted">
                  Step {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-ink">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{step.body}</p>
            </motion.li>
          ))}
        </motion.ol>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
            <span className="kicker shrink-0">Classic example</span>
            <q className="truncate text-sm font-medium italic text-ink">
              Fine. Do whatever you want.
            </q>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={onExample}
            className="self-start sm:self-auto"
          >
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
          <IconTile>
            <Sparkle className="h-4 w-4 motion-safe:animate-pulse" />
          </IconTile>
          <div>
            <p className="text-sm font-semibold text-ink">
              Reading the message from several angles
            </p>
            <p className="text-xs text-muted">
              Finding evidence, ambiguity markers, and plausible interpretations…
            </p>
          </div>
        </div>
        <Skeleton className="mt-5 h-1.5 w-full" />
        <div className="mt-5 space-y-2.5">
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-3 w-3/5" />
        </div>
      </Card>
      <div className="grid gap-3 md:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
          <Card key={item} className="panel-pad">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-24" />
            </div>
            <Skeleton className="mt-4 h-4 w-3/4" />
            <Skeleton className="mt-3 h-3 w-full" />
            <Skeleton className="mt-2 h-3 w-5/6" />
            <Skeleton className="mt-5 h-12 w-full rounded-xl" />
          </Card>
        ))}
      </div>
    </div>
  );
}

export function SafetyPanel({ safety }: { safety: SafetyAssessment }) {
  return (
    <motion.div variants={fadeUp} initial="hidden" animate="show">
      <Card className="overflow-hidden border-danger/30">
        <div className="border-b border-danger/20 bg-danger-soft px-5 py-4">
          <div className="flex items-start gap-3">
            <IconTile tone="danger">
              <AlertTriangle className="h-5 w-5" />
            </IconTile>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-danger">
                  This message can’t be optimized here
                </h2>
                {safety.category ? (
                  <Badge tone="danger" className="capitalize">
                    {safety.category.replace(/_/g, " ")}
                  </Badge>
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
    </motion.div>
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
    <motion.div variants={fadeUp} initial="hidden" animate="show">
      <Card className="panel-pad">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <IconTile tone="mint">
            <Check className="h-5 w-5" />
          </IconTile>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-ink">
                This message looks clear
              </h2>
              <Badge tone="mint" dot>
                Risk <span className="font-mono">{risk.score}/100</span>
              </Badge>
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
              {!loading ? <Sparkle className="h-3.5 w-3.5" /> : null}
              Analyze anyway
            </Button>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export function StaleBanner({ onRerun }: { onRerun: () => void }) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-3 rounded-2xl border border-amber/30 bg-amber-soft px-4 py-3 text-xs text-amber sm:flex-row sm:items-center"
    >
      <span className="flex flex-1 items-start gap-2.5">
        <Refresh className="mt-px h-4 w-4 shrink-0" />
        <span>
          Your draft or context changed. The reading below describes the previous
          version.
        </span>
      </span>
      <Button size="sm" variant="secondary" onClick={onRerun} className="self-start sm:self-auto">
        Re-analyze
      </Button>
    </motion.div>
  );
}

const caveatTones = {
  neutral: "border-line bg-surface-2/60 text-muted",
  amber: "border-amber/25 bg-amber-soft text-amber",
  mint: "border-mint/25 bg-mint-soft text-mint",
} as const;

export function Caveat({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: keyof typeof caveatTones;
}) {
  return (
    <div
      className={cx(
        "flex items-start gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed",
        caveatTones[tone],
      )}
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

/** Inline error with an icon; used wherever a request can fail. */
export function ErrorNotice({
  children,
  action,
  className,
}: {
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={cx(
        "flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-soft px-3 py-2.5 text-xs leading-relaxed text-danger",
        className,
      )}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </motion.div>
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
    <Card className="panel-pad flex flex-col items-center py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl border border-dashed border-line-strong bg-surface-2 text-ink-soft">
        {icon}
      </span>
      <h3 className="mt-4 text-lg font-semibold tracking-tight text-ink">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">
        {body}
      </p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </Card>
  );
}
