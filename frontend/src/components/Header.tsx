import { Lock, MirrorMark } from "./Icons";
import { cx } from "../lib/cx";
import { providerLabel } from "../lib/format";
import type { Theme } from "../lib/theme";
import { ThemeToggle } from "./ThemeToggle";
import { Tooltip } from "./ui";

export function Header({
  provider,
  online,
  theme,
  onToggleTheme,
}: {
  provider: string | null;
  online: boolean | null;
  theme: Theme;
  onToggleTheme: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-lg backdrop-saturate-150">
      <div className="mx-auto flex h-14 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-surface shadow-card">
            <MirrorMark className="h-5 w-5 text-accent" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-[15px] font-bold leading-tight tracking-tight text-ink">
              IntentMirror
            </span>
            <span className="hidden truncate text-[11px] text-muted sm:block">
              See how it lands before you send.
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Tooltip
            align="end"
            content="No accounts, database, or telemetry. Drafts live only in this browser tab."
          >
            <span
              tabIndex={0}
              className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface/70 px-2.5 text-[11px] font-medium text-ink-soft"
            >
              <Lock className="h-3.5 w-3.5 text-mint" />
              <span className="hidden sm:inline">Not saved</span>
              <span className="sm:hidden">Private</span>
            </span>
          </Tooltip>

          <Tooltip
            align="end"
            className="hidden sm:inline-flex"
            content={
              online === false
                ? "The API is not reachable. Start the FastAPI backend."
                : "Analysis engine status"
            }
          >
            <span
              tabIndex={0}
              className={cx(
                "focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium",
                online
                  ? "border-mint/25 bg-mint-soft text-mint"
                  : online === false
                    ? "border-danger/25 bg-danger-soft text-danger"
                    : "border-line bg-surface/70 text-muted",
              )}
            >
              <span
                className={cx(
                  "h-1.5 w-1.5 rounded-full",
                  online ? "bg-mint" : online === false ? "bg-danger" : "bg-faint",
                )}
                aria-hidden="true"
              />
              {online === false
                ? "API offline"
                : provider
                  ? providerLabel(provider)
                  : "Checking API"}
            </span>
          </Tooltip>

          <span className="mx-0.5 hidden h-5 w-px bg-line-strong sm:block" aria-hidden="true" />

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
