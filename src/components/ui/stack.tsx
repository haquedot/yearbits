import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import type { SurfaceElement } from "@/components/ui/surface"
import { cn } from "@/lib/utils"

const stackVariants = cva("flex flex-col", {
  variants: {
    gap: {
      none: "gap-0",
      xs: "gap-1",
      sm: "gap-2",
      md: "gap-4",
      lg: "gap-6",
      xl: "gap-8",
      "2xl": "gap-12",
    },
    align: {
      stretch: "items-stretch",
      start: "items-start",
      center: "items-center",
      end: "items-end",
    },
    justify: {
      start: "justify-start",
      center: "justify-center",
      end: "justify-end",
      between: "justify-between",
    },
  },
  defaultVariants: {
    gap: "md",
    align: "stretch",
    justify: "start",
  },
})

export interface StackProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof stackVariants> {
  as?: SurfaceElement
}

const Stack = React.forwardRef<HTMLElement, StackProps>(
  (
    { as: Component = "div", className, gap, align, justify, ...props },
    ref
  ) => {
    return React.createElement(Component, {
      ref,
      "data-slot": "stack",
      className: cn(stackVariants({ gap, align, justify }), className),
      ...props,
    })
  }
)
Stack.displayName = "Stack"

export { Stack, stackVariants }

