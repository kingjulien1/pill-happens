"use client";

import { useId, type ComponentProps, type CSSProperties } from "react";
import { Button } from "@base-ui/react/button";
import { ArrowRight, LoaderCircle, type LucideIcon } from "lucide-react";
import { CheckInCardBorder } from "@/features/check-ins/check-in-card-border";
import { useVisibleMotion } from "@/hooks/use-visible-motion";
import type { AppThemeHex } from "@/lib/app-theme";
import { cn } from "@/lib/utils";
import { IntakeLogSymbol } from "./intake-log-symbol";
import styles from "./secondary-intake-button.module.css";

type SecondaryIntakeButtonProps = ComponentProps<typeof Button> & {
  face?: AppThemeHex;
  detail?: string;
  leadingIcon?: LucideIcon;
  pending?: boolean;
};

export function SecondaryIntakeButton({
  children,
  detail,
  leadingIcon: LeadingIcon,
  face,
  pending = false,
  disabled,
  className,
  style,
  type = "button",
  "aria-describedby": describedBy,
  "aria-busy": busy,
  ...props
}: SecondaryIntakeButtonProps) {
  const id = useId();
  const visibilityRef = useVisibleMotion<HTMLSpanElement>(
    !disabled && !pending,
  );
  const paint = { "--secondary-face-tint": face } as CSSProperties;
  const showDetail = !!detail && !pending;

  return (
    <Button
      {...props}
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || busy}
      aria-labelledby={
        props["aria-labelledby"] ?? (props["aria-label"] ? undefined : id)
      }
      aria-describedby={
        [showDetail && id + "-detail", describedBy].filter(Boolean).join(" ") ||
        undefined
      }
      data-dialog-primary-button
      className={
        typeof className === "function"
          ? (state) => cn(styles.button, className(state))
          : cn(styles.button, className)
      }
      style={
        typeof style === "function"
          ? (state) => ({ ...paint, ...style(state) })
          : { ...paint, ...style }
      }
    >
      <CheckInCardBorder palette="violet-triad" />
      <span className={styles.copy} ref={visibilityRef}>
        <span className={styles.label}>
          <span className={styles.leading} aria-hidden="true">
            {pending ? (
              <LoaderCircle className={styles.spinner} />
            ) : LeadingIcon ? (
              <LeadingIcon size={22} strokeWidth={2.5} />
            ) : (
              <IntakeLogSymbol />
            )}
          </span>
          <span id={id}>{children}</span>
        </span>
        {showDetail && (
          <span className={styles.detail} id={id + "-detail"}>
            {detail}
          </span>
        )}
      </span>
      <ArrowRight className={styles.arrow} aria-hidden="true" />
    </Button>
  );
}
