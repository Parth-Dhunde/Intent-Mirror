import { Lock, MirrorMark } from "./Icons";
import { cx } from "../lib/cx";
import { providerLabel } from "../lib/format";

export function Header({
  provider,
  online,
}: {
  provider: string | null;
  online: boolean | null;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <MirrorMark className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold leading-tight tracking-tight text-ink">
              IntentMirror
            </p>
            <p className="hidden truncate text-xs text-muted sm:block">
              See how it lands before you send.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/80 px-2.5 py-1.5 text-[11px] font-medium text-ink-soft"
            title="No accounts, database, or telemetry. Drafts live only in this browser tab."
          >
            <Lock className="h-3.5 w-3.5 text-mint" />
            <span className="hidden sm:inline">Not saved</span>
            <span className="sm:hidden">Private</span>
          </span>
          <span
            className={cx(
              "hidden items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-medium sm:inline-flex",
              online
                ? "border-mint/20 bg-mint-soft/60 text-mint"
                : online === false
                  ? "border-danger/20 bg-danger-soft/70 text-danger"
                  : "border-line bg-surface/80 text-muted",
            )}
            title={
              online === false
                ? "The API is not reachable. Start the FastAPI backend."
                : "Analysis engine status"
            }
          >
            <span
              className={cx(
                "h-1.5 w-1.5 rounded-full",
                online ? "bg-mint" : online === false ? "bg-danger" : "bg-line-strong",
              )}
            />
            {online === false
              ? "API offline"
              : provider
                ? providerLabel(provider)
                : "Checking API"}
          </span>
        </div>
      </div>
    </header>
  );
}
