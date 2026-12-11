import { useId, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { motion } from "motion/react";
import { cx } from "../lib/cx";

export interface TabDefinition<T extends string> {
  id: T;
  label: string;
  icon: ReactNode;
  count?: number;
  preview?: boolean;
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
  panels,
  label,
}: {
  tabs: TabDefinition<T>[];
  active: T;
  onChange: (id: T) => void;
  panels: Record<T, ReactNode>;
  label: string;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const indicatorId = useId();

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const next = tabs[nextIndex];
    onChange(next.id);
    refs.current[next.id]?.focus();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className="scrollbar-thin flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface-2/70 p-1"
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                refs.current[tab.id] = element;
              }}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cx(
                "relative inline-flex min-w-fit flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:gap-2 sm:text-[13px]",
                selected ? "text-ink" : "text-muted hover:text-ink",
              )}
            >
              {selected ? (
                <motion.span
                  layoutId={`tab-indicator-${indicatorId}`}
                  className="absolute inset-0 rounded-lg border border-line bg-surface shadow-card"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  aria-hidden="true"
                />
              ) : null}
              <span
                className={cx(
                  "relative transition-colors",
                  selected ? "text-accent-strong" : "text-muted",
                )}
              >
                {tab.icon}
              </span>
              <span className="relative">{tab.label}</span>
              {typeof tab.count === "number" && tab.count > 0 ? (
                <span
                  className={cx(
                    "relative rounded-full px-1.5 py-px font-mono text-[10px] tabular-nums",
                    selected
                      ? "bg-accent-soft text-accent-strong"
                      : "bg-ink/[0.06] text-muted",
                  )}
                >
                  {tab.count}
                </span>
              ) : null}
              {tab.preview ? (
                <span className="relative hidden rounded-full border border-line-strong px-1.5 py-px text-[9px] uppercase tracking-[0.08em] text-muted md:inline">
                  Preview
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab.id}`}
          hidden={tab.id !== active}
          tabIndex={0}
          className="mt-4 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-canvas"
        >
          {panels[tab.id]}
        </div>
      ))}
    </div>
  );
}
