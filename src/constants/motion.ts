import type { TargetAndTransition, Transition, Variants } from 'framer-motion';

export const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;
export const EASE_EMPHASIS = [0.16, 1, 0.3, 1] as const;
export const EASE_EXIT = [0.4, 0, 1, 1] as const;

export const SPRING_MICRO: Transition = {
  type: 'spring',
  stiffness: 620,
  damping: 36,
  mass: 0.55,
};

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 34,
  mass: 0.7,
};

export const SPRING_SMOOTH: Transition = {
  type: 'spring',
  stiffness: 340,
  damping: 30,
  mass: 0.85,
};

export const SPRING_BOUNCY: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 22,
  mass: 0.75,
};

export const SPRING_GENTLE: Transition = {
  type: 'spring',
  stiffness: 240,
  damping: 26,
  mass: 0.95,
};

export const SPRING_SHEET: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 36,
  mass: 0.85,
};

export const PAGE_VARIANTS: Variants = {
  initial: (direction: number = 1) => ({
    opacity: 0,
    y: direction >= 0 ? 14 : -12,
    scale: 0.992,
  }),
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.28, ease: EASE_PREMIUM },
  },
  exit: (direction: number = 1) => ({
    opacity: 0,
    y: direction >= 0 ? -10 : 12,
    scale: 0.994,
    transition: { duration: 0.16, ease: EASE_EXIT },
  }),
};

export const SUBVIEW_SLIDE_VARIANTS: Variants = {
  initial: (direction: number = 1) => ({
    opacity: 0,
    x: direction >= 0 ? 28 : -28,
    scale: 0.994,
  }),
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.28, ease: EASE_PREMIUM },
  },
  exit: (direction: number = 1) => ({
    opacity: 0,
    x: direction >= 0 ? -24 : 24,
    scale: 0.994,
    transition: { duration: 0.16, ease: EASE_EXIT },
  }),
};

export const STAGGER_CONTAINER: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.025,
    },
  },
};

export const STAGGER_FAST: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.028,
      delayChildren: 0.015,
    },
  },
};

export const STAGGER_ITEM: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: EASE_PREMIUM },
  },
};

export const SLIDE_HORIZONTAL: Variants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 28 : -28,
    opacity: 0,
    scale: 0.988,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: SPRING_SMOOTH,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -28 : 28,
    opacity: 0,
    scale: 0.988,
    transition: { duration: 0.15, ease: EASE_EXIT },
  }),
};

export const COLLAPSE_VARIANTS: Variants = {
  initial: { opacity: 0, height: 0, y: -4 },
  animate: {
    opacity: 1,
    height: 'auto',
    y: 0,
    transition: {
      height: { duration: 0.24, ease: EASE_PREMIUM },
      opacity: { duration: 0.2, delay: 0.04 },
      y: { duration: 0.22, ease: EASE_PREMIUM },
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    y: -4,
    transition: {
      opacity: { duration: 0.14 },
      height: { duration: 0.2, ease: EASE_PREMIUM },
      y: { duration: 0.16 },
    },
  },
};

export const MODAL_OVERLAY_VARIANTS: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2, ease: EASE_PREMIUM } },
  exit: { opacity: 0, transition: { duration: 0.16, ease: EASE_EXIT } },
};

export const MODAL_WINDOW_VARIANTS: Variants = {
  initial: { opacity: 0, scale: 0.94, y: 18 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: SPRING_SMOOTH,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 12,
    transition: { duration: 0.16, ease: EASE_EXIT },
  },
};

export const ERROR_SHAKE_ANIMATE: TargetAndTransition = {
  x: [0, -7, 6, -4, 3, -1, 0],
  transition: { duration: 0.36, ease: 'easeInOut' },
};

export const FLAG_WAVE_ANIMATE: TargetAndTransition = {
  rotate: [0, -18, 12, -5, 0],
  scale: [1, 1.2, 1],
  transition: { duration: 0.42, ease: EASE_PREMIUM },
};
