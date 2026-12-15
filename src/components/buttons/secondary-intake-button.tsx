"use client";

import {
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { Button } from "@base-ui/react/button";
import {
  ArrowRight,
  LoaderCircle,
  LockKeyhole,
  Stamp,
  type LucideIcon,
} from "lucide-react";
import { useVisibleMotion } from "@/hooks/use-visible-motion";
import type { AppThemeHex } from "@/lib/app-theme";
import { cn } from "@/lib/utils";
import styles from "./secondary-intake-button.module.css";

type SecondaryIntakeButtonProps = ComponentProps<typeof Button> & {
  face?: AppThemeHex;
  detail?: string;
  backdrop?: ReactNode;
  leadingIcon?: LucideIcon | ReactElement;
  pending?: boolean;
};

export function SecondaryIntakeButton({
  children,
  detail,
  leadingIcon: LeadingIcon,
  backdrop,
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
      {backdrop}
      <span aria-hidden="true" data-button-rim className={styles.rim} />
      <span className={styles.copy} ref={visibilityRef}>
        <span data-button-leading className={styles.leading} aria-hidden="true">
          {pending ? (
            <LoaderCircle className={styles.spinner} />
          ) : isValidElement(LeadingIcon) ? (
            LeadingIcon
          ) : LeadingIcon ? (
            <LeadingIcon size={22} strokeWidth={2.5} />
          ) : (
            <Stamp size={22} strokeWidth={2.25}>
              <path
                d="m19.5 2 .85 2.15 2.15.85-2.15.85-.85 2.15-.85-2.15L16.5 5l2.15-.85Z"
                fill="currentColor"
                stroke="none"
              />
            </Stamp>
          )}
        </span>
        <span id={id}>{children}</span>
        {showDetail && (
          <span data-button-detail className={styles.detail} id={id + "-detail"}>
            {detail}
          </span>
        )}
      </span>
      {disabled && !pending ? (
        <LockKeyhole className={styles.arrow} aria-hidden="true" />
      ) : (
        <ArrowRight data-button-arrow className={styles.arrow} aria-hidden="true" />
      )}
    </Button>
  );
}
