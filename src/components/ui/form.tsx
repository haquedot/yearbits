import * as React from "react"
import { cn } from "cn"

export type FormProps = React.ComponentProps<"form">

/**
 * Sanctioned accessible form wrapper primitive keeping feature modules free of raw HTML tags.
 */
const Form = React.forwardRef<HTMLFormElement, FormProps>(
  ({ className, ...props }, ref) => {
    return (
      <form
        ref={ref}
        data-slot="form"
        className={cn("w-full", className)}
        {...props}
      />
    )
  }
)
Form.displayName = "Form"

export { Form }

