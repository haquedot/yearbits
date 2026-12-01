import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import type { SurfaceElement } from "@/components/ui/surface"
import { cn } from "@/lib/utils"

const containerVariants = cva("mx-auto w-full px-4 sm:px-6 lg:px-8", {
  variants: {
    size: {
      sm: "max-w-2xl",
      md: "max-w-4xl",
      lg: "max-w-6xl",
      xl: "max-w-7xl",
      full: "max-w-none",
    },
  },
  defaultVariants: {
    size: "lg",
  },
})

export interface ContainerProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof containerVariants> {
  as?: SurfaceElement
}

const Container = React.forwardRef<HTMLElement, ContainerProps>(
  ({ as: Component = "div", className, size, ...props }, ref) => {
    return React.createElement(Component, {
      ref,
      "data-slot": "container",
      className: cn(containerVariants({ size }), className),
      ...props,
    })
  }
)
Container.displayName = "Container"

export { Container, containerVariants }

