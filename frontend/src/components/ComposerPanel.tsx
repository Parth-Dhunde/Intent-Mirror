import type { ContextMessage, ContextRole, RelationshipType } from "../lib/types";
import { countWords, relationshipLabels } from "../lib/format";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Close, Plus, Sparkle, Trash } from "./Icons";
import { Badge, Button, Card, Disclosure, Textarea } from "./ui";
import { ErrorNotice } from "./States";
import { cx } from "../lib/cx";

const MAX_CONTEXT = 30;

const roleOptions: { value: ContextRole; label: string }[] = [
  { value: "recipient", label: "They wrote" },
  { value: "sender", label: "I wrote" },
  { value: "other", label: "Someone else" },
];

export function ComposerPanel({
  draft,
  onDraftChange,
  context,
  onContextChange,
  relationship,
  onRelationshipChange,
  onAnalyze,
  onLoadExample,
  onAddContext,
  onRemoveContext,
  onClearContext,
  analyzing,
  error,
  onDismissError,
  isStale,
}: {
  draft: string;
  onDraftChange: (value: string) => void;
  context: ContextMessage[];
  onContextChange: (id: string, patch: Partial<ContextMessage>) => void;
  relationship: RelationshipType;
  onRelationshipChange: (value: RelationshipType) => void;
  onAnalyze: () => void;
  onLoadExample: () => void;
  onAddContext: () => void;
  onRemoveContext: (id: string) => void;
  onClearContext: () => void;
  analyzing: boolean;
  error: string | null;
  onDismissError: () => void;
  isStale: boolean;
}) {
  const includedCount = context.filter(
    (message) => message.include && message.content.trim(),
  ).length;

  return (
    <Card className="overflow-hidden shadow-lift">
      <div className="border-b border-line px-5 py-4">
        <p className="eyebrow">Compose</p>
        <h2 className="mt-1 text-xl font-bold tracking-tight text-ink">
          What are you trying to say?
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Paste a real message. IntentMirror reads the text — never your private
          intent.
        </p>
      </div>

      <div className="space-y-5 p-5">
        <div>
          <div className="mb-1.5 flex items-end justify-between gap-3">
            <label htmlFor="draft" className="label mb-0">
              Your draft
            </label>
            <span className="font-mono text-[11px] tabular-nums text-muted">
              {countWords(draft)} words · {draft.length}/5,000
            </span>
          </div>
          <Textarea
            id="draft"
            className="min-h-[148px] text-[15px]"
            value={draft}
            maxLength={5000}
            onChange={(event) => onDraftChange(event.target.value)}
            placeholder="Paste or write the message you are about to send…"
            aria-describedby="draft-help"
          />
          <div className="mt-1.5 flex items-center justify-between gap-3">
            <p id="draft-help" className="text-[11px] text-muted">
              Evidence is quoted from this text only.
            </p>
            <button
              type="button"
              onClick={onLoadExample}
              className="quiet-link shrink-0 text-[11px]"
            >
              Try the classic example
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="relationship" className="label">
            Who is this for?
          </label>
          <select
            id="relationship"
            className="field h-10 py-2"
            value={relationship}
            onChange={(event) =>
              onRelationshipChange(event.target.value as RelationshipType)
            }
          >
            {Object.entries(relationshipLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <div className="mt-2">
            <Disclosure summary="Why does relationship matter?">
              Relationship type changes which readings are plausible. It does not
              identify a real person or reveal their feelings.
            </Disclosure>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface-2/50">
          <div className="flex items-center justify-between gap-2 border-b border-line py-2 pl-3 pr-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink">Prior context</span>
              <Badge tone={includedCount ? "accent" : "outline"}>
                {includedCount} included
              </Badge>
            </div>
            <div className="flex items-center gap-1">
              {context.length ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onClearContext}
                  aria-label="Remove all context messages"
                  title="Remove all context messages"
                >
                  <Trash className="h-3.5 w-3.5" />
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="ghost"
                onClick={onAddContext}
                disabled={context.length >= MAX_CONTEXT}
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>
          </div>

          <div className="space-y-2.5 p-3">
            {context.length === 0 ? (
              <button
                type="button"
                onClick={onAddContext}
                className="focus-ring group w-full rounded-xl border border-dashed border-line-strong px-3 py-5 text-center text-xs leading-relaxed text-muted transition-colors hover:border-accent/60 hover:bg-accent-soft/40 hover:text-ink-soft"
              >
                <Plus className="mx-auto mb-1.5 h-4 w-4 text-muted transition-colors group-hover:text-accent-strong" />
                Add the message before this one.
                <span className="mt-0.5 block text-[11px] text-muted">
                  Context often changes the reading.
                </span>
              </button>
            ) : null}

            <AnimatePresence initial={false}>
            {context.map((message, index) => (
              <motion.div
                key={message.id}
                layout="position"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.18 }}
                className="rounded-xl border border-line bg-surface p-2.5 shadow-card"
              >
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label={`Role of context message ${index + 1}`}
                    className="h-7 min-w-0 flex-1 rounded-md border border-transparent bg-surface-2 px-1.5 text-[11px] font-medium text-ink-soft focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25"
                    value={message.role}
                    onChange={(event) =>
                      onContextChange(message.id, {
                        role: event.target.value as ContextRole,
                      })
                    }
                  >
                    {roleOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <label className="flex cursor-pointer items-center gap-1.5 rounded-md px-1 py-1 text-[11px] text-muted hover:text-ink">
                    <input
                      type="checkbox"
                      className="focus-ring h-3.5 w-3.5 rounded accent-accent"
                      checked={message.include}
                      onChange={(event) =>
                        onContextChange(message.id, {
                          include: event.target.checked,
                        })
                      }
                    />
                    Use
                  </label>
                  <button
                    type="button"
                    onClick={() => onRemoveContext(message.id)}
                    className="focus-ring grid h-7 w-7 place-items-center rounded-md text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                    aria-label={`Remove context message ${index + 1}`}
                  >
                    <Close className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Textarea
                  compact
                  aria-label={`Content of context message ${index + 1}`}
                  className="mt-1.5 min-h-[64px] border-transparent bg-transparent px-1.5 hover:border-line focus:bg-surface"
                  value={message.content}
                  maxLength={5000}
                  placeholder="What was said just before this?"
                  onChange={(event) =>
                    onContextChange(message.id, { content: event.target.value })
                  }
                />
              </motion.div>
            ))}
            </AnimatePresence>
          </div>
        </div>

        {error ? (
          <ErrorNotice
            action={
              <button
                type="button"
                onClick={onDismissError}
                className="focus-ring rounded p-0.5 hover:bg-danger/10"
                aria-label="Dismiss error"
              >
                <Close className="h-3.5 w-3.5" />
              </button>
            }
          >
            {error}
          </ErrorNotice>
        ) : null}

        {isStale ? (
          <div className="flex items-center gap-2 rounded-xl border border-amber/30 bg-amber-soft px-3 py-2 text-xs text-amber">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Inputs changed since this analysis.
          </div>
        ) : null}

        <Button
          variant="primary"
          size="lg"
          className={cx("w-full", analyzing && "cursor-progress")}
          onClick={onAnalyze}
          loading={analyzing}
          disabled={!draft.trim()}
        >
          {!analyzing ? <Sparkle className="h-4 w-4" /> : null}
          {analyzing ? "Reading the message…" : "Analyze how this may be read"}
        </Button>
        <p className="text-center text-[11px] text-muted">
          Interpretations are hypotheses, never facts about a person.
        </p>
      </div>
    </Card>
  );
}
