/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f4f1ea",
        surface: "#fffdf9",
        "surface-2": "#f8f5ee",
        ink: "#17151d",
        "ink-soft": "#3b3743",
        muted: "#68626f",
        line: "#ded8cd",
        "line-strong": "#cbc4b8",
        accent: "#5446d6",
        "accent-strong": "#3f32b4",
        "accent-soft": "#ece9ff",
        mint: "#166b50",
        "mint-soft": "#e2f4eb",
        amber: "#8a5200",
        "amber-soft": "#fbeed6",
        danger: "#a92018",
        "danger-soft": "#fbe7e4",
      },
      fontFamily: {
        display: [
          "Iowan Old Style",
          "Palatino Linotype",
          "Book Antiqua",
          "Georgia",
          "serif",
        ],
        sans: [
          "Inter",
          "Segoe UI",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        mono: ["Cascadia Code", "Consolas", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(23, 21, 29, 0.04), 0 18px 44px -30px rgba(23, 21, 29, 0.35)",
        lift: "0 2px 4px rgba(23, 21, 29, 0.05), 0 24px 56px -32px rgba(23, 21, 29, 0.4)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 240ms ease-out both",
      },
    },
  },
  plugins: [],
};
