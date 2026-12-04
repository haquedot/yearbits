import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const headingVariants = cva(
  "font-heading tracking-tight text-foreground scroll-m-20",
  {
    variants: {
      size: {
        display: "text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl",
        h1: "text-3xl font-bold leading-tight sm:text-4xl",
        h2: "text-2xl font-bold leading-tight sm:text-3xl",
        h3: "text-xl font-semibold leading-snug sm:text-2xl",
        h4: "text-lg font-semibold leading-snug",
        h5: "text-base font-semibold leading-snug",
        h6: "text-sm font-semibold uppercase tracking-wide",
      },
      tone: {
        default: "text-foreground",
        primary: "text-primary",
        muted: "text-muted-foreground",
        accent: "text-accent-foreground",
      },
      tabular: {
        true: "tabular-nums",
        false: "",
      },
      font: {
        heading: "font-heading",
        story: "font-story",
        pixel: "font-pixel tracking-normal",
        sans: "font-sans",
        mono: "font-mono",
      },
    },
    defaultVariants: {
      size: "h2",
      tone: "default",
      tabular: false,
      font: "heading",
    },
  }
)

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface HeadingProps
  extends React.HTMLAttributes<HTMLHeadingElement>,
    VariantProps<typeof headingVariants> {
  level?: HeadingLevel
}

const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ level = 2, size, tone, tabular, font, className, ...props }, ref) => {
    const tag = `h${level}` as const
    const resolvedSize = size ?? (`h${level}` as VariantProps<typeof headingVariants>["size"])
    return React.createElement(tag, {
      ref,
      "data-slot": "heading",
      className: cn(
        headingVariants({ size: resolvedSize, tone, tabular, font }),
        className
      ),
      ...props,
    })
  }
)
Heading.displayName = "Heading"

export { Heading, headingVariants }

