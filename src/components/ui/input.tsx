import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import styles from "./input-highlight.module.css";
import { cn } from "@/lib/utils";

export const inputSurface =
  "border border-input bg-transparent outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

function Input({ className, type, highlight, ...props }: React.ComponentProps<"input"> & { highlight?: "read" | "missing" | "calculated" | "partial" }) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      data-highlight={highlight}
      className={cn(
        inputSurface,
        highlight && styles.highlight,
        "h-11 w-full min-w-0 rounded-xl px-3 py-2 text-base transition-colors file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
