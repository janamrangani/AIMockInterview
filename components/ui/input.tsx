import * as React from "react";
import { cn } from "@/lib/utils";
import { field } from "@/lib/styles";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        field,
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export { Input };
