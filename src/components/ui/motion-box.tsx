"use client"

import * as React from "react"
import { motion, type HTMLMotionProps } from "framer-motion"

import {
  fadeUpVariants,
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

export { MotionBox }

