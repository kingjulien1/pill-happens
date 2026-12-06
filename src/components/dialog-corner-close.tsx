import type { ComponentProps } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./dialog-close.module.css";

/** Shared close face with an expanded touch target and an accessible name. */
export function DialogCornerClose({
  className,
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label="Close"
      data-dialog-corner-close=""
      {...props}
      className={cn(styles.cornerClose, className)}
    >
      <X aria-hidden="true" size={19} strokeWidth={2.68} />
    </button>
  );
}
