import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const textVariants = cva("leading-relaxed", {
  variants: {
    size: {
      xs: "text-xs",
      sm: "text-sm",
      base: "text-base",
      lg: "text-lg",
      xl: "text-xl",
    },
    tone: {
      default: "text-foreground",
      muted: "text-muted-foreground",
      primary: "text-primary",
      accent: "text-accent-foreground",
      destructive: "text-destructive",
      inherit: "text-inherit",
    },
    weight: {
      normal: "font-normal",
      medium: "font-medium",
      semibold: "font-semibold",
      bold: "font-bold",
    },
    mono: {
      true: "font-mono",
      false: "",
    },
    font: {
      sans: "font-sans",
      heading: "font-heading",
      story: "font-story",
      pixel: "font-pixel",
      mono: "font-mono",
    },
    tabular: {
      true: "tabular-nums",
      false: "",
    },
  },
  defaultVariants: {
    size: "base",
    tone: "default",
    weight: "normal",
    mono: false,
    tabular: false,
  },
})

export type TextElement =
  | "p"
  | "span"
  | "strong"
  | "em"
  | "small"
  | "kbd"
  | "code"
  | "div"

export interface TextProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof textVariants> {
  as?: TextElement
}

const Text = React.forwardRef<HTMLElement, TextProps>(
  (
    {
      as: Component = "p",
      className,
      size,
      tone,
      weight,
      mono,
      font,
      tabular,
      ...props
    },
    ref
  ) => {
    const resolvedFont = font ?? (mono ? "mono" : "sans")
    return React.createElement(Component, {
      ref,
      "data-slot": "text",
      className: cn(
        textVariants({ size, tone, weight, mono, font: resolvedFont, tabular }),
        className
      ),
      ...props,
    })
  }
)
Text.displayName = "Text"

export { Text, textVariants }

