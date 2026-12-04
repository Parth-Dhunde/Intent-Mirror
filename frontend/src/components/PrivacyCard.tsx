import { useEffect, useState } from "react";
import { Lock, Shield, Trash } from "./Icons";
import { Badge, Button, Card, Disclosure, Toggle } from "./ui";

export function PrivacyCard({
  redactPii,
  onRedactPiiChange,
  piiCount,
  onClear,
}: {
  redactPii: boolean;
  onRedactPiiChange: (value: boolean) => void;
  piiCount: number;
  onClear: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => setConfirming(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirming]);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-start gap-3 border-b border-line bg-surface-2/60 px-4 py-3.5">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-mint-soft text-mint">
          <Lock className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-ink">Private by default</h2>
            <Badge tone="mint">Not saved</Badge>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            No accounts, database, or analytics. Your draft lives only in this
            browser tab.
          </p>
        </div>
      </div>

      <div className="space-y-4 p-4">
        <Toggle
          id="redact-pii"
          checked={redactPii}
          onChange={onRedactPiiChange}
          label="Redact sensitive details"
          description="Replace emails, phone numbers, links, card numbers, and API keys before the message reaches the model."
        />

        {piiCount > 0 ? (
          <div className="flex gap-2 rounded-xl border border-mint/20 bg-mint-soft/60 px-3 py-2 text-xs leading-relaxed text-mint">
            <Shield className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {piiCount} identifier{piiCount === 1 ? "" : "s"} replaced in the copy
              sent for analysis. The original stays in your draft.
            </span>
          </div>
        ) : null}

        <Disclosure summary="What leaves this browser?">
          Your message and included context are sent to the configured model
          provider only when you run an analysis, simulation, or rewrite. In the
          default demo mode, a local rules-based engine handles requests. Nothing
          is written to a server-side store.
        </Disclosure>

        <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
          <span className="text-xs text-muted">Start over without saving</span>
          {confirming ? (
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  setConfirming(false);
                  onClear();
                }}
              >
                Clear everything
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirming(true)}
              aria-label="Clear the conversation"
            >
              <Trash className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
