import * as React from "react"
import Link from "next/link"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const appLinkVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium outline-none transition-all focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        inline:
          "inline text-primary underline-offset-4 hover:underline rounded-sm",
        nav: "rounded-full px-3.5 py-1.5 text-foreground/80 hover:bg-muted/70 hover:text-foreground",
        navActive:
          "rounded-full bg-accent px-3.5 py-1.5 font-semibold text-accent-foreground shadow-tactile-sm",
        primary:
          "bg-primary text-primary-foreground shadow-tactile-primary tactile-interactive hover:bg-primary/90 gap-2 px-4 py-2 font-semibold rounded-full",
        secondary:
          "bg-secondary text-secondary-foreground border border-border shadow-tactile-sm tactile-interactive hover:bg-secondary/80 gap-2 px-4 py-2 rounded-full",
        outline:
          "border border-border bg-card text-foreground shadow-tactile-sm tactile-interactive hover:bg-muted gap-2 px-4 py-2 rounded-full",
        ghost:
          "text-foreground hover:bg-muted/70 gap-2 px-3 py-1.5 rounded-lg",
      },
      size: {
        default: "",
        sm: "text-xs px-3 py-1.5",
        lg: "text-base px-5 py-2.5",
      },
    },
    defaultVariants: {
      variant: "inline",
      size: "default",
    },
  }
)

export interface AppLinkProps
  extends React.ComponentProps<typeof Link>,
    VariantProps<typeof appLinkVariants> {
  external?: boolean
  native?: boolean
}

const AppLink = React.forwardRef<HTMLAnchorElement, AppLinkProps>(
  (
    { className, variant, size, external, native, href, children, ...props },
    ref
  ) => {
    const classes = cn(appLinkVariants({ variant, size }), className)

    if (external || native) {
      return (
        <a
          ref={ref}
          data-slot="app-link"
          href={typeof href === "string" ? href : href.pathname ?? "#"}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className={classes}
          {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {children}
        </a>
      )
    }

    return (
      <Link
        ref={ref}
        data-slot="app-link"
        href={href}
        className={classes}
        {...props}
      >
        {children}
      </Link>
    )
  }
)
AppLink.displayName = "AppLink"

export { AppLink, appLinkVariants }

