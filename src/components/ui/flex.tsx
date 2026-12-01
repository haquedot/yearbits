import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import type { SurfaceElement } from "@/components/ui/surface"
import { cn } from "@/lib/utils"

const flexVariants = cva("flex", {
  variants: {
    direction: {
      row: "flex-row",
      col: "flex-col",
      "row-reverse": "flex-row-reverse",
      "responsive-row": "flex-col sm:flex-row",
    },
    gap: {
      none: "gap-0",
      xs: "gap-1",
      sm: "gap-2",
      md: "gap-4",
      lg: "gap-6",
      xl: "gap-8",
    },
    align: {
      stretch: "items-stretch",
      start: "items-start",
      center: "items-center",
      end: "items-end",
      baseline: "items-baseline",
    },
    justify: {
      start: "justify-start",
      center: "justify-center",
      end: "justify-end",
      between: "justify-between",
      around: "justify-around",
    },
    wrap: {
      nowrap: "flex-nowrap",
      wrap: "flex-wrap",
    },
  },
  defaultVariants: {
    direction: "row",
    gap: "md",
    align: "center",
    justify: "start",
    wrap: "nowrap",
  },
})

export interface FlexProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof flexVariants> {
  as?: SurfaceElement
}

const Flex = React.forwardRef<HTMLElement, FlexProps>(
  (
    {
      as: Component = "div",
      className,
      direction,
      gap,
      align,
      justify,
      wrap,
      ...props
    },
    ref
  ) => {
    return React.createElement(Component, {
      ref,
      "data-slot": "flex",
      className: cn(
        flexVariants({ direction, gap, align, justify, wrap }),
        className
      ),
      ...props,
    })
  }
)
Flex.displayName = "Flex"

export { Flex, flexVariants }

