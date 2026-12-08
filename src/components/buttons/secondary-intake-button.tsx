"use client";

import {
  isValidElement,
  useId,
  type ReactElement,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { Button } from "@base-ui/react/button";
import { ArrowRight, LoaderCircle, Stamp, type LucideIcon } from "lucide-react";
import { useVisibleMotion } from "@/hooks/use-visible-motion";
import type { AppThemeHex } from "@/lib/app-theme";
import { cn } from "@/lib/utils";
import styles from "./secondary-intake-button.module.css";

type SecondaryIntakeButtonProps = ComponentProps<typeof Button> & {
  face?: AppThemeHex;
  detail?: string;
  leadingIcon?: LucideIcon | ReactElement;
  pending?: boolean;
};

function SecondaryButtonRim() {
  const id = useId();
  const outline = `#${id}-outline`;
  // Of 38 units around the rounded outline, each main color gets 10 and each accent gets 4.
  return (
    <svg className={styles.rim} aria-hidden="true" focusable="false">
      <defs>
        <rect id={id + "-outline"} className={styles.outline} pathLength="38" />
        <mask
          id={id + "-rim"}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="100%"
          height="100%"
        >
          <use href={outline} fill="none" stroke="white" strokeWidth="2.75" />
        </mask>
      </defs>
      <g mask={`url(#${id}-rim)`}>
        <rect width="100%" height="100%" fill="var(--color-purple-500)" />
        <g className={styles.bands} fill="none" strokeWidth="20">
          <use
            href={outline}
            stroke="var(--color-fuchsia-400)"
            strokeDasharray="0 10 4 24"
          />
          <use
            href={outline}
            stroke="var(--color-violet-600)"
            strokeDasharray="0 14 10 14"
          />
          <use
            href={outline}
            stroke="var(--color-pink-300)"
            strokeDasharray="0 24 4 10"
          />
          <use
            href={outline}
            stroke="var(--color-indigo-700)"
            strokeDasharray="0 28 10 0"
          />
          <use
            href={outline}
            stroke="var(--color-purple-500)"
            strokeDasharray="10 28"
          />
        </g>
      </g>
    </svg>
  );
}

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
      <SecondaryButtonRim />
      <span className={styles.copy} ref={visibilityRef}>
        <span className={styles.leading} aria-hidden="true">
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
          <span className={styles.detail} id={id + "-detail"}>
            {detail}
          </span>
        )}
      </span>
      <ArrowRight className={styles.arrow} aria-hidden="true" />
    </Button>
  );
}
