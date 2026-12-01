"use client"

import * as React from "react"
import {
  motion,
  useReducedMotion,
  type HTMLMotionProps,
} from "framer-motion"

import {
  fadeUpVariants,
  MOTION_TIMING,
  scaleInVariants,
  staggerContainerVariants,
} from "@/config/motion"
import { cn } from "@/lib/utils"

export type MotionPreset = "fadeUp" | "scaleIn" | "stagger" | "none"

const presetMap = {
  fadeUp: fadeUpVariants,
  scaleIn: scaleInVariants,
  stagger: staggerContainerVariants,
  none: undefined,
} as const

export interface MotionBoxProps extends HTMLMotionProps<"div"> {
  preset?: MotionPreset
}

const MotionBox = React.forwardRef<HTMLDivElement, MotionBoxProps>(
  ({ preset = "fadeUp", className, children, ...props }, ref) => {
    const variants = presetMap[preset]

    return (
      <motion.div
        ref={ref}
        data-slot="motion-box"
        variants={variants}
        initial={variants ? "hidden" : undefined}
        animate={variants ? "visible" : undefined}
        className={cn(className)}
        {...props}
      >
        {children}
      </motion.div>
    )
  }
)
MotionBox.displayName = "MotionBox"

export interface SceneTransitionProps {
  sceneKey: string
  className?: string
  children: React.ReactNode
}

/**
 * Coordinates animated story scene transitions while honoring prefers-reduced-motion.
 */
export function SceneTransition({
  sceneKey,
  className,
  children,
}: SceneTransitionProps) {
  const prefersReducedMotion = useReducedMotion()

  if (prefersReducedMotion) {
    return (
      <div data-slot="scene-transition" className={cn(className)}>
        {children}
      </div>
    )
  }

  return (
    <motion.div
      key={sceneKey}
      data-slot="scene-transition"
      variants={fadeUpVariants}
      initial="hidden"
      animate="visible"
      className={cn(className)}
    >
      {children}
    </motion.div>
  )
}

export interface AnimatedCounterProps {
  value: number
  durationMs?: number
  className?: string
}

/**
 * Smoothly animates a numeric stat within MOTION_TIMING.counterMaxMs (<= 1.2s),
 * or immediately renders the final static value when reduced motion is enabled.
 */
export function AnimatedCounter({
  value,
  durationMs = 950,
  className,
}: AnimatedCounterProps) {
  const prefersReducedMotion = useReducedMotion()
  const safeDuration = Math.min(durationMs, MOTION_TIMING.counterMaxMs)
  const [displayValue, setDisplayValue] = React.useState<number>(() =>
    prefersReducedMotion ? value : 0
  )

  React.useEffect(() => {
    if (prefersReducedMotion || value === 0) {
      return
    }

    let rafId = 0
    const startTime = performance.now()

    const step = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / safeDuration)
      // Ease-out cubic for tactile deceleration
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayValue(Math.round(value * eased))
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step)
      }
    }

    rafId = window.requestAnimationFrame(step)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [value, safeDuration, prefersReducedMotion])

  const shownValue = prefersReducedMotion || value === 0 ? value : displayValue

  const formatted = React.useMemo(
    () => new Intl.NumberFormat("en-US").format(shownValue),
    [shownValue]
  )

  return (
    <span data-slot="animated-counter" className={cn("tabular-nums", className)}>
      {formatted}
    </span>
  )
}

export { MotionBox }
