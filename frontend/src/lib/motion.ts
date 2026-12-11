import type { Transition, Variants } from "motion/react";

/** Shared motion presets. Only transform and opacity are animated. */
export const easeOut = [0.22, 1, 0.36, 1] as const;

export const quick: Transition = { duration: 0.26, ease: easeOut };

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: quick },
};

export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: quick },
};
