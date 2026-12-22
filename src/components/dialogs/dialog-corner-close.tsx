import type { ComponentProps } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./dialog-close.module.css";

/** Header action with the shared corner face and expanded touch target. */
export function DialogCornerButton({
  className,
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={cn(styles.cornerClose, className)}
    />
  );
}

export function DialogCornerClose(props: ComponentProps<"button">) {
  return (
    <DialogCornerButton aria-label="Close" data-dialog-corner-close="" {...props}>
      <X aria-hidden="true" size={19} strokeWidth={2.68} />
    </DialogCornerButton>
  );
}
