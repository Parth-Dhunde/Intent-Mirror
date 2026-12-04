import { useEffect, useState } from "react";
import type {
  AnalyzeResponse,
  DiffToken,
  RewriteResponse,
  RewriteResult,
  RewriteStyle,
  Verification,
} from "../lib/types";
import { likelihoodMeta, styleMeta } from "../lib/format";
import { cx } from "../lib/cx";
import {
  AlertTriangle,
  Check,
  Refresh,
  Shield,
  Sparkle,
  Wand,
} from "./Icons";
import { Badge, Button, Card, CopyButton, Disclosure } from "./ui";
import { Caveat, SafetyPanel } from "./States";

const styleOrder: RewriteStyle[] = ["direct", "warm", "formal"];

function IntentSelector({
  analysis,
  onConfirm,
}: {
  analysis: AnalyzeResponse;
  onConfirm: (intent: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [customIntent, setCustomIntent] = useState("");

  const selectedOption = analysis.intent_options.find(
    (option) => option.id === selectedId,
  );
  const confirmed = customIntent.trim() || selectedOption?.label || "";
  const canConfirm = confirmed.trim().length >= 3;

  return (
    <Card className="panel-pad">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong">
          <Sparkle className="h-5 w-5" />
        </span>
        <div>
          <p className="eyebrow">Before rewriting</p>
          <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">
            What did you actually mean?
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            A rewrite needs a fixed meaning. Confirm your intent — the tool will not
            infer it from the message.
          </p>
        </div>
      </div>

      <fieldset className="mt-5">
        <legend className="label">
          {analysis.intent_options.length
            ? "Choose the closest option"
            : "Describe your intent"}
        </legend>
        <div className="space-y-2">
          {analysis.intent_options.map((option) => {
            const checked = selectedId === option.id;
            return (
              <label
                key={option.id}
                className={cx(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2",
                  checked
                    ? "border-accent/40 bg-accent-soft/50"
                    : "border-line bg-surface-2/40 hover:border-line-strong",
                )}
              >
                <input
                  type="radio"
                  name="confirmed-intent"
                  className="mt-0.5 h-4 w-4 border-line-strong text-accent accent-accent focus:ring-accent"
                  checked={checked}
                  onChange={() => {
                    setSelectedId(option.id);
                    setCustomIntent("");
                  }}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug text-ink">
                    {option.label}
                  </span>
                  {option.description ? (
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                      {option.description}
                    </span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-4">
        <label htmlFor="custom-intent" className="label">
          Or write it in your own words
        </label>
        <textarea
          id="custom-intent"
          className="field min-h-[78px]"
          value={customIntent}
          maxLength={500}
          onChange={(event) => {
            setCustomIntent(event.target.value);
            if (event.target.value.trim()) setSelectedId(null);
          }}
          placeholder="e.g., I am disappointed about the missed deadline, but I still want to keep working together."
        />
        <p className="mt-1 text-[11px] text-muted">
          {customIntent.trim().length}/500 characters · this becomes the anchor for
          verification.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          onClick={() => onConfirm(confirmed.trim())}
          disabled={!canConfirm}
        >
          <Wand className="h-4 w-4" />
          Confirm intent &amp; rewrite
        </Button>
        {confirmed ? (
          <span className="text-[11px] text-muted">
            Anchored to: <span className="text-ink-soft">{confirmed}</span>
          </span>
        ) : (
          <span className="text-[11px] text-muted">
            Select an option or describe it to continue.
          </span>
        )}
      </div>

      <div className="mt-4">
        <Disclosure summary="Why can’t IntentMirror guess my intent?">
          Reading a message is probabilistic; knowing what you meant is not. Without
          an explicit anchor, a “polished” rewrite can quietly add claims,
          commitments, or emotions you never intended.
        </Disclosure>
      </div>
    </Card>
  );
}

function FlagRow({
  label,
  ok,
  detail,
}: {
  label: string;
  ok: boolean;
  detail: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <span
        className={cx(
          "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full",
          ok ? "bg-mint-soft text-mint" : "bg-danger-soft text-danger",
        )}
      >
        {ok ? <Check className="h-2.5 w-2.5" /> : <AlertTriangle className="h-2.5 w-2.5" />}
      </span>
      <div>
        <p className="text-[11px] font-semibold text-ink-soft">{label}</p>
        <p className="text-[10px] leading-relaxed text-muted">{detail}</p>
      </div>
    </div>
  );
}

function VerificationPanel({ verification }: { verification: Verification }) {
  const methodLabel =
    verification.method === "llm"
      ? "Independent LLM verifier"
      : verification.method === "safety"
        ? "Safety verifier"
        : "Heuristic verifier";

  return (
    <div
      className={cx(
        "rounded-2xl border p-4",
        verification.passed
          ? "border-mint/25 bg-mint-soft/45"
          : "border-amber/30 bg-amber-soft/50",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={cx(
              "grid h-7 w-7 place-items-center rounded-lg",
              verification.passed
                ? "bg-mint/10 text-mint"
                : "bg-amber/10 text-amber",
            )}
          >
            {verification.passed ? (
              <Shield className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">
              {verification.passed
                ? "Meaning preservation verified"
                : "Not verified — treat as a draft"}
            </p>
            <p className="text-[11px] text-muted">
              {methodLabel} · {likelihoodMeta[verification.confidence].label}
            </p>
          </div>
        </div>
        <Badge tone={verification.passed ? "mint" : "amber"}>
          {verification.passed ? "Passed" : "Review"}
        </Badge>
      </div>

      <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
        <FlagRow
          label="Intent match"
          ok={verification.intent_match}
          detail={
            verification.intent_match
              ? "The rewrite preserves your confirmed meaning."
              : "The rewrite may not match your confirmed intent."
          }
        />
        <FlagRow
          label="No added claims"
          ok={!verification.added_claims}
          detail={
            verification.added_claims
              ? "New factual content appeared."
              : "No new factual content detected."
          }
        />
        <FlagRow
          label="No added commitments"
          ok={!verification.added_commitments}
          detail={
            verification.added_commitments
              ? "A promise or deadline may have been introduced."
              : "No new promises or deadlines detected."
          }
        />
        <FlagRow
          label="No added emotions"
          ok={!verification.added_emotions}
          detail={
            verification.added_emotions
              ? "An emotion not in your intent may have been introduced."
              : "No new emotional claims detected."
          }
        />
        <FlagRow
          label="No added requests"
          ok={!verification.added_requests}
          detail={
            verification.added_requests
              ? "A request or demand may have been introduced."
              : "No new requests detected."
          }
        />
        <FlagRow
          label="No tone drift"
          ok={!verification.tone_drift}
          detail={
            verification.tone_drift
              ? "The style may have shifted further than intended."
              : "Tone stays within the chosen style."
          }
        />
      </div>

      {verification.reasons.length ? (
        <ul className="mt-3 space-y-1 border-t border-line pt-3">
          {verification.reasons.map((reason) => (
            <li
              key={reason}
              className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft"
            >
              <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-current" />
              {reason}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function DiffColumn({
  title,
  tokens,
  side,
}: {
  title: string;
  tokens: DiffToken[];
  side: "before" | "after";
}) {
  return (
    <div
      className={cx(
        "rounded-2xl border p-4",
        side === "before"
          ? "border-line bg-surface-2/50"
          : "border-mint/25 bg-mint-soft/30",
      )}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
        {title}
      </p>
      <p className="mt-2 whitespace-pre-wrap font-display text-[15px] leading-relaxed text-ink">
        {tokens.map((token, index) =>
          token.changed ? (
            side === "before" ? (
              <del
                key={index}
                className="rounded bg-danger-soft/80 px-0.5 text-danger decoration-danger/40"
              >
                {token.text}
              </del>
            ) : (
              <ins
                key={index}
                className="rounded bg-mint-soft px-0.5 text-ink no-underline"
              >
                {token.text}
              </ins>
            )
          ) : (
            <span key={index}>{token.text}</span>
          ),
        )}
      </p>
    </div>
  );
}

function RewriteResultView({ result }: { result: RewriteResult }) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <DiffColumn title="Before" tokens={result.diff.before} side="before" />
        <DiffColumn title="After" tokens={result.diff.after} side="after" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-muted">
          Word-level diff. Highlighted text is not a judgment of quality.
        </p>
        <CopyButton
          text={result.text}
          id={`rewrite-${result.id}`}
          label="Copy rewrite"
          variant="primary"
          size="md"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface-2/50 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            What changed
          </p>
          <ul className="mt-2 space-y-1.5">
            {result.what_changed.map((item) => (
              <li
                key={item}
                className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft"
              >
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-surface-2/50 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            What stayed the same
          </p>
          <ul className="mt-2 space-y-1.5">
            {result.what_stayed_same.map((item) => (
              <li
                key={item}
                className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft"
              >
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-mint" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <VerificationPanel verification={result.verification} />

      {result.attempts > 1 ? (
        <p className="text-[11px] text-muted">
          Verifier accepted this version after {result.attempts} attempts.
        </p>
      ) : null}
    </div>
  );
}

export function RewritePanel({
  analysis,
  confirmedIntent,
  rewrites,
  loading,
  error,
  onConfirmIntent,
  onEditIntent,
  onRegenerate,
}: {
  analysis: AnalyzeResponse;
  confirmedIntent: string;
  rewrites: RewriteResponse | null;
  loading: boolean;
  error: string | null;
  onConfirmIntent: (intent: string) => void;
  onEditIntent: () => void;
  onRegenerate: () => void;
}) {
  const [selectedStyle, setSelectedStyle] = useState<RewriteStyle>("direct");

  useEffect(() => {
    if (rewrites?.rewrites.length) {
      setSelectedStyle(rewrites.rewrites[0].style);
    }
  }, [rewrites]);

  if (rewrites?.safety.flagged) {
    return <SafetyPanel safety={rewrites.safety} />;
  }

  if (!confirmedIntent) {
    return (
      <div className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-danger/20 bg-danger-soft px-4 py-3 text-xs leading-relaxed text-danger"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}
        <IntentSelector analysis={analysis} onConfirm={onConfirmIntent} />
        <Caveat>
          Rewrites are generated only after you confirm your intent. That anchor is
          what the independent verifier checks against.
        </Caveat>
      </div>
    );
  }

  const result =
    rewrites?.rewrites.find((item) => item.style === selectedStyle) ??
    rewrites?.rewrites[0] ??
    null;

  return (
    <div className="space-y-4">
      <Card className="panel-pad">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Confirmed intent</p>
            <p className="mt-1.5 max-w-2xl font-display text-lg font-medium leading-snug text-ink">
              “{confirmedIntent}”
            </p>
          </div>
          <Button size="sm" variant="ghost" onClick={onEditIntent}>
            Change intent
          </Button>
        </div>

        {rewrites && rewrites.rewrites.length ? (
          <div className="mt-4">
            <div
              className="flex flex-wrap gap-1 rounded-xl border border-line bg-surface-2/70 p-1"
              role="group"
              aria-label="Rewrite style"
            >
              {styleOrder.map((style) => {
                const available = rewrites.rewrites.some(
                  (item) => item.style === style,
                );
                const active = result?.style === style;
                return (
                  <button
                    key={style}
                    type="button"
                    aria-pressed={active}
                    disabled={!available}
                    onClick={() => setSelectedStyle(style)}
                    className={cx(
                      "flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-40",
                      active
                        ? "bg-surface text-ink shadow-sm"
                        : "text-muted hover:text-ink-soft",
                    )}
                  >
                    {styleMeta[style].label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-muted">
              {styleMeta[result?.style ?? "direct"].description}
            </p>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-3 py-2 text-xs leading-relaxed text-danger"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="flex-1">{error}</span>
            <Button size="sm" variant="ghost" onClick={onRegenerate}>
              Retry
            </Button>
          </div>
        ) : null}
      </Card>

      {loading ? (
        <Card className="panel-pad">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent">
              <Wand className="h-4 w-4 animate-pulse" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">
                Rewriting and verifying against your intent
              </p>
              <p className="text-xs text-muted">
                Drafting three styles, then checking each for new meaning…
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="h-28 animate-pulse rounded-2xl bg-surface-2" />
            <div className="h-28 animate-pulse rounded-2xl bg-surface-2" />
          </div>
        </Card>
      ) : null}

      {!loading && rewrites && result ? (
        <>
          <RewriteResultView result={result} />
          {rewrites.warnings.length ? (
            <Caveat tone="amber">
              <span className="font-semibold">Warnings: </span>
              {rewrites.warnings.join(" ")}
            </Caveat>
          ) : null}
          <Caveat>{rewrites.meta.disclaimer}</Caveat>
          <div className="flex justify-end">
            <Button size="sm" variant="secondary" onClick={onRegenerate}>
              <Refresh className="h-3.5 w-3.5" />
              Generate again
            </Button>
          </div>
        </>
      ) : null}

      {!loading && !rewrites && !error ? (
        <Card className="panel-pad">
          <p className="text-sm text-muted">
            No rewrites yet for this intent.
          </p>
          <Button className="mt-3" variant="primary" size="sm" onClick={onRegenerate}>
            <Wand className="h-3.5 w-3.5" />
            Generate rewrites
          </Button>
        </Card>
      ) : null}

      {!loading && rewrites && !result && !error ? (
        <Card className="panel-pad">
          <p className="text-sm text-muted">
            No rewrites were returned for this intent.
          </p>
          <Button className="mt-3" variant="secondary" size="sm" onClick={onRegenerate}>
            <Refresh className="h-3.5 w-3.5" />
            Try again
          </Button>
        </Card>
      ) : null}
    </div>
  );
}
