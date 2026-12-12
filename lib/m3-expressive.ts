// Material 3 (M3) Expressive Motion Physics & Variant Primitives
// Reference: https://m3.material.io/blog/building-with-m3-expressive

export const M3_SPRING_EXPRESSIVE_SPATIAL = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 22,
  mass: 0.9,
};

export const M3_SPRING_FAST_SPATIAL = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 28,
  mass: 0.8,
};

export const M3_SPRING_STANDARD_SPATIAL = {
  type: 'spring' as const,
  stiffness: 430,
  damping: 32,
  mass: 0.9,
};

export const M3_EASE_EFFECTS = [0.2, 0, 0, 1] as const;

export const M3_TRANSITION_EFFECTS = {
  duration: 0.18,
  ease: M3_EASE_EFFECTS,
};

export const m3DialogOverlay = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.18, ease: M3_EASE_EFFECTS },
};

export const m3DialogSurface = {
  initial: { opacity: 0, scale: 0.92, y: 18 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.94, y: 12 },
  transition: M3_SPRING_EXPRESSIVE_SPATIAL,
};

export const m3MenuSurface = {
  initial: { opacity: 0, scale: 0.9, y: -8 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.92, y: -6 },
  transition: M3_SPRING_FAST_SPATIAL,
};

export const m3WorkspaceTransition = {
  initial: { opacity: 0, y: 10, scale: 0.992 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -8, scale: 0.994 },
  transition: M3_SPRING_STANDARD_SPATIAL,
};

export const m3PanelSwap = {
  initial: { opacity: 0, x: -10, scale: 0.985 },
  animate: { opacity: 1, x: 0, scale: 1 },
  exit: { opacity: 0, x: 8, scale: 0.985 },
  transition: M3_SPRING_FAST_SPATIAL,
};

export const m3StaggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.03,
    },
  },
};

export const m3StaggerItem = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: M3_SPRING_EXPRESSIVE_SPATIAL,
  },
};

export const m3CardHover = {
  y: -3,
  scale: 1.008,
  transition: M3_SPRING_FAST_SPATIAL,
};

export const m3ButtonTap = {
  scale: 0.955,
  transition: M3_SPRING_FAST_SPATIAL,
};
