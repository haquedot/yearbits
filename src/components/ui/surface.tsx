import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const surfaceVariants = cva("", {
  variants: {
    variant: {
      transparent: "bg-transparent",
      card: "rounded-xl border border-border bg-card text-card-foreground shadow-tactile-sm",
      elevated:
        "rounded-2xl border border-border bg-card text-card-foreground shadow-tactile",
      muted: "rounded-xl border border-border/70 bg-muted text-foreground",
      secondary:
        "rounded-xl border border-border bg-secondary text-secondary-foreground shadow-tactile-sm",
      accent: "rounded-xl border border-border/60 bg-accent text-accent-foreground",
      recessed:
        "rounded-xl border border-input bg-card text-foreground shadow-tactile-inset",
      pill: "rounded-full border border-border bg-card text-card-foreground shadow-tactile",
    },
    padding: {
      none: "",
      xs: "p-2",
      sm: "p-3",
      md: "p-4 sm:p-5",
      lg: "p-6 sm:p-8",
    },
  },
  defaultVariants: {
    variant: "transparent",
    padding: "none",
  },
})

export type SurfaceElement =
  | "div"
  | "section"
  | "main"
  | "header"
  | "footer"
  | "nav"
  | "article"
  | "aside"

export interface SurfaceProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof surfaceVariants> {
  as?: SurfaceElement
}

const Surface = React.forwardRef<HTMLElement, SurfaceProps>(
  ({ as: Component = "div", className, variant, padding, ...props }, ref) => {
    return React.createElement(Component, {
      ref,
      "data-slot": "surface",
      className: cn(surfaceVariants({ variant, padding }), className),
      ...props,
    })
  }
)
Surface.displayName = "Surface"

export { Surface, surfaceVariants }

