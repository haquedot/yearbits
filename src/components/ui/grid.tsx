import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import type { SurfaceElement } from "@/components/ui/surface"
import { cn } from "@/lib/utils"

const gridVariants = cva("grid", {
  variants: {
    columns: {
      1: "grid-cols-1",
      2: "grid-cols-1 sm:grid-cols-2",
      3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
      4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
      auto: "grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]",
    },
    gap: {
      none: "gap-0",
      xs: "gap-1.5",
      sm: "gap-3",
      md: "gap-4",
      lg: "gap-6",
      xl: "gap-8",
    },
  },
  defaultVariants: {
    columns: 1,
    gap: "md",
  },
})

export interface GridProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof gridVariants> {
  as?: SurfaceElement
}

const Grid = React.forwardRef<HTMLElement, GridProps>(
  ({ as: Component = "div", className, columns, gap, ...props }, ref) => {
    return React.createElement(Component, {
      ref,
      "data-slot": "grid",
      className: cn(gridVariants({ columns, gap }), className),
      ...props,
    })
  }
)
Grid.displayName = "Grid"

export { Grid, gridVariants }

