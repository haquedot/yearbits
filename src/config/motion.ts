import type { Variants } from "framer-motion"

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const

export const MOTION_TIMING = {
  fastMs: 250,
  normalMs: 350,
  slowMs: 450,
  staggerMs: 70,
  counterMaxMs: 1200,
  autoplayIntervalMs: 7000,
} as const

export const MOTION_SECONDS = {
  fast: MOTION_TIMING.fastMs / 1000,
  normal: MOTION_TIMING.normalMs / 1000,
  slow: MOTION_TIMING.slowMs / 1000,
  stagger: MOTION_TIMING.staggerMs / 1000,
} as const

export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_SECONDS.normal,
      ease: MOTION_EASE,
    },
  },
}

export const scaleInVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: MOTION_SECONDS.fast,
      ease: MOTION_EASE,
    },
  },
}

export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: MOTION_SECONDS.stagger,
      delayChildren: 0.05,
    },
  },
}

export const sceneTransitionVariants: Variants = {
  enter: {
    opacity: 0,
    y: 16,
  },
  center: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_SECONDS.slow,
      ease: MOTION_EASE,
    },
  },
  exit: {
    opacity: 0,
    y: -12,
    transition: {
      duration: MOTION_SECONDS.fast,
      ease: MOTION_EASE,
    },
  },
}

