/** Colour tokens resolve to CSS variables defined in src/index.css (light on
 * :root, dark on .dark). Values are RGB channels so opacity modifiers such as
 * `bg-accent/20` keep working. */
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;
/** Hairline tokens carry their own alpha, multiplied by any opacity modifier. */
const hairline = (name) =>
  `rgb(var(--c-${name}) / calc(var(--a-${name}) * <alpha-value>))`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: token("canvas"),
        surface: token("surface"),
        "surface-2": token("surface-2"),
        ink: token("ink"),
        "ink-soft": token("ink-soft"),
        muted: token("muted"),
        faint: token("faint"),
        line: hairline("line"),
        "line-strong": hairline("line-strong"),
        accent: token("accent"),
        "accent-hover": token("accent-hover"),
        "accent-strong": token("accent-strong"),
        "accent-soft": token("accent-soft"),
        "on-accent": token("on-accent"),
        ring: token("ring"),
        mint: token("mint"),
        "mint-soft": token("mint-soft"),
        amber: token("amber"),
        "amber-soft": token("amber-soft"),
        danger: token("danger"),
        "danger-soft": token("danger-soft"),
      },
      fontFamily: {
        display: [
          '"Plus Jakarta Sans"',
          "Inter",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
        sans: ["Inter", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        mono: [
          '"JetBrains Mono"',
          "Cascadia Code",
          "Consolas",
          "ui-monospace",
          "monospace",
        ],
      },
      letterSpacing: {
        tight: "-0.012em",
        tighter: "-0.02em",
      },
      borderRadius: {
        sm: "6px",
        md: "8px",
        lg: "10px",
        xl: "12px",
        "2xl": "16px",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        lift: "var(--shadow-lift)",
        pop: "var(--shadow-pop)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 260ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 180ms ease-out both",
        shimmer: "shimmer 1.4s ease-in-out infinite",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};
