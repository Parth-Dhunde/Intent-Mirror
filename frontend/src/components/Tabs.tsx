import { useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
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
        className="scrollbar-thin flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface-2/80 p-1"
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
                "inline-flex min-w-fit flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:gap-2 sm:px-3 sm:text-[13px]",
                selected
                  ? "bg-surface text-ink shadow-sm"
                  : "text-muted hover:bg-surface/60 hover:text-ink-soft",
              )}
            >
              <span className={selected ? "text-accent" : "text-muted"}>
                {tab.icon}
              </span>
              <span>{tab.label}</span>
              {typeof tab.count === "number" && tab.count > 0 ? (
                <span
                  className={cx(
                    "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                    selected
                      ? "bg-accent-soft text-accent-strong"
                      : "bg-line/60 text-muted",
                  )}
                >
                  {tab.count}
                </span>
              ) : null}
              {tab.preview ? (
                <span className="hidden rounded-full border border-line px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em] text-muted md:inline">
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
          className="mt-4 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          {panels[tab.id]}
        </div>
      ))}
    </div>
  );
}
