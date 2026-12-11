import {
  cloneElement,
  forwardRef,
  useEffect,
  useId,
  useState,
} from "react";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ReactElement,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "motion/react";
import { Check, Copy } from "./Icons";
import { cx } from "../lib/cx";
import { useCopy } from "../lib/useCopy";

/* ------------------------------------------------------------------------ */
/* Button                                                                    */
/* ------------------------------------------------------------------------ */

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-on-accent shadow-card hover:bg-accent-hover disabled:bg-surface-2 disabled:text-muted disabled:shadow-none",
  secondary:
    "border border-line-strong bg-surface text-ink shadow-card hover:border-ink/25 hover:bg-surface-2 disabled:text-muted disabled:opacity-60",
  ghost:
    "text-ink-soft hover:bg-ink/[0.06] hover:text-ink disabled:text-muted disabled:opacity-50",
  danger:
    "border border-danger/30 bg-danger-soft text-danger hover:bg-danger/15 disabled:opacity-50",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-lg px-2.5 text-xs",
  md: "h-10 gap-2 rounded-xl px-4 text-sm",
  lg: "h-12 gap-2.5 rounded-xl px-5 text-sm",
  icon: "h-9 w-9 rounded-xl",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "secondary",
    size = "md",
    loading = false,
    className,
    children,
    disabled,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cx(
        "focus-ring inline-flex select-none items-center justify-center font-semibold",
        "transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-out",
        "motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 motion-safe:active:scale-[0.97]",
        "disabled:cursor-not-allowed disabled:hover:translate-y-0",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner className="h-4 w-4" /> : null}
      {children}
    </button>
  );
});

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cx("animate-spin", className ?? "h-5 w-5")}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="8.5"
        stroke="currentColor"
        strokeWidth="2.2"
        opacity="0.25"
      />
      <path
        d="M20.5 12a8.5 8.5 0 00-8.5-8.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------------ */
/* Badge                                                                     */
/* ------------------------------------------------------------------------ */

export type BadgeTone =
  | "neutral"
  | "accent"
  | "mint"
  | "amber"
  | "danger"
  | "outline";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "border-line bg-surface-2 text-ink-soft",
  accent: "border-accent/25 bg-accent-soft text-accent-strong",
  mint: "border-mint/25 bg-mint-soft text-mint",
  amber: "border-amber/25 bg-amber-soft text-amber",
  danger: "border-danger/25 bg-danger-soft text-danger",
  outline: "border-line-strong bg-transparent text-muted",
};

const badgeDots: Record<BadgeTone, string> = {
  neutral: "bg-faint",
  accent: "bg-accent",
  mint: "bg-mint",
  amber: "bg-amber",
  danger: "bg-danger",
  outline: "bg-faint",
};

export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-5",
        badgeTones[tone],
        className,
      )}
    >
      {dot ? (
        <span
          className={cx("h-1.5 w-1.5 rounded-full", badgeDots[tone])}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------------ */
/* Card                                                                      */
/* ------------------------------------------------------------------------ */

export function Card({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-line bg-surface shadow-card",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** Small icon tile used at the start of card headers. */
export function IconTile({
  tone = "accent",
  size = "md",
  children,
}: {
  tone?: "accent" | "mint" | "amber" | "danger" | "neutral";
  size?: "sm" | "md";
  children: ReactNode;
}) {
  const tones = {
    accent: "bg-accent-soft text-accent-strong",
    mint: "bg-mint-soft text-mint",
    amber: "bg-amber-soft text-amber",
    danger: "bg-danger-soft text-danger",
    neutral: "bg-surface-2 text-ink-soft",
  } as const;
  return (
    <span
      className={cx(
        "grid shrink-0 place-items-center",
        size === "sm" ? "h-7 w-7 rounded-lg" : "h-10 w-10 rounded-xl",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------------ */
/* Textarea                                                                  */
/* ------------------------------------------------------------------------ */

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { compact?: boolean }
>(function Textarea({ className, compact = false, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cx("field", compact && "field-sm", className)}
      {...props}
    />
  );
});

/* ------------------------------------------------------------------------ */
/* Tooltip                                                                   */
/* ------------------------------------------------------------------------ */

export function Tooltip({
  content,
  children,
  align = "center",
  className,
}: {
  content: ReactNode;
  children: ReactElement<{ "aria-describedby"?: string }>;
  align?: "center" | "end";
  className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const shift = align === "center" ? "-50%" : "0%";

  return (
    <span
      className={cx("relative inline-flex", className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {cloneElement(children, { "aria-describedby": open ? id : undefined })}
      <AnimatePresence>
        {open ? (
          <motion.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0, x: shift, y: -3 }}
            animate={{ opacity: 1, x: shift, y: 0 }}
            exit={{ opacity: 0, x: shift }}
            transition={{ duration: 0.12, ease: "easeOut" }}
            className={cx(
              "pointer-events-none absolute top-full z-50 mt-2 w-max max-w-[16rem] rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-medium leading-snug text-ink-soft shadow-pop",
              align === "center" ? "left-1/2" : "right-0",
            )}
          >
            {content}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}

/* ------------------------------------------------------------------------ */
/* Loading skeleton                                                          */
/* ------------------------------------------------------------------------ */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("skeleton", className ?? "h-3 w-full")} aria-hidden="true" />;
}

/* ------------------------------------------------------------------------ */
/* Animated values                                                           */
/* ------------------------------------------------------------------------ */

const easeOut = [0.22, 1, 0.36, 1] as const;

/** Counts up from 0 to `value`. Screen readers get the final value directly. */
export function AnimatedNumber({
  value,
  duration = 0.8,
  className,
}: {
  value: number;
  duration?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);

  useEffect(() => {
    if (reduce) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: easeOut,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, duration, reduce]);

  return (
    <span className={className}>
      <span aria-hidden="true">{display}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

/** A progress bar that slides in from the left (transform only). */
export function AnimatedBar({
  value,
  barClassName,
  className,
  delay = 0,
  ...aria
}: {
  value: number;
  barClassName: string;
  className?: string;
  delay?: number;
  "aria-label"?: string;
}) {
  const clamped = Math.max(3, Math.min(100, value));
  return (
    <div
      className={cx(
        "relative h-1.5 overflow-hidden rounded-full bg-surface-2",
        className,
      )}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      {...aria}
    >
      <motion.div
        className={cx("absolute inset-0 rounded-full", barClassName)}
        initial={{ x: "-100%" }}
        animate={{ x: `${clamped - 100}%` }}
        transition={{ duration: 0.7, ease: easeOut, delay }}
      />
    </div>
  );
}

/** Three-step meter for categorical likelihood/confidence. */
export function StepMeter({
  steps,
  filled,
  barClassName,
  label,
  delay = 0,
}: {
  steps: number;
  filled: number;
  barClassName: string;
  label: string;
  delay?: number;
}) {
  return (
    <div
      className="flex items-center gap-1"
      role="img"
      aria-label={label}
    >
      {Array.from({ length: steps }, (_, index) => (
        <span
          key={index}
          className="relative h-1.5 w-6 overflow-hidden rounded-full bg-surface-2 ring-1 ring-inset ring-line"
        >
          {index < filled ? (
            <motion.span
              className={cx("absolute inset-0 rounded-full", barClassName)}
              initial={{ x: "-100%" }}
              animate={{ x: "0%" }}
              transition={{
                duration: 0.35,
                ease: easeOut,
                delay: delay + index * 0.08,
              }}
            />
          ) : null}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Toggle switch                                                             */
/* ------------------------------------------------------------------------ */

export function Toggle({
  checked,
  onChange,
  label,
  description,
  id,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  id: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-semibold text-ink">
          {label}
        </label>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>
        ) : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          "focus-ring relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors duration-150",
          checked ? "border-accent bg-accent" : "border-line-strong bg-surface-2",
        )}
      >
        <span className="sr-only">{label}</span>
        <span
          className={cx(
            "absolute left-0.5 top-0.5 h-[18px] w-[18px] rounded-full bg-surface shadow-sm ring-1 ring-line-strong transition-transform duration-200 ease-out",
            checked ? "translate-x-5" : "translate-x-0",
          )}
        />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Disclosure                                                                */
/* ------------------------------------------------------------------------ */

export function Disclosure({
  summary,
  children,
}: {
  summary: string;
  children: ReactNode;
}) {
  return (
    <details className="group rounded-xl border border-line bg-surface-2/60 px-3 py-2 transition-colors hover:border-line-strong">
      <summary className="focus-ring -mx-1 flex cursor-pointer list-none items-center justify-between gap-3 rounded-md px-1 text-xs font-semibold text-ink-soft marker:hidden [&::-webkit-details-marker]:hidden">
        {summary}
        <span
          className="text-muted transition-transform duration-200 group-open:rotate-180"
          aria-hidden="true"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none">
            <path
              d="M5 7.5l5 5 5-5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </summary>
      <div className="disclosure-body pt-2 text-xs leading-relaxed text-muted">
        {children}
      </div>
    </details>
  );
}

/* ------------------------------------------------------------------------ */
/* Copy button                                                               */
/* ------------------------------------------------------------------------ */

export function CopyButton({
  text,
  id,
  label = "Copy",
  className,
  variant = "secondary",
  size = "sm",
}: {
  text: string;
  id: string;
  label?: string;
  className?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const { copiedId, copy } = useCopy();
  const copied = copiedId === id;

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={() => void copy(text, id)}
      aria-label={copied ? "Copied to clipboard" : label}
    >
      <span className="relative grid h-3.5 w-3.5 place-items-center">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={copied ? "check" : "copy"}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.14 }}
            className="grid place-items-center"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </motion.span>
        </AnimatePresence>
      </span>
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </Button>
  );
}
