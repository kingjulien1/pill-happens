"use client";

import { useId, type ReactNode, type RefObject } from "react";
import { ArrowRight } from "lucide-react";
import { CheckInCardBorder } from "@/features/check-ins/check-in-card-border";
import { cn } from "@/lib/utils";
import frameStyles from "@/features/medications/cards/card-frame.module.css";
import controlStyles from "@/components/layout/today-controls.module.css";
import styles from "./intake-launch-button.module.css";

/** Both launch faces share the same border, hit area and accessible label. */
export function LaunchButtonSurface({
  frame,
  appearance,
  label,
  detail,
  icon,
  children,
  opensDialog,
  onClick,
}: {
  frame: RefObject<HTMLDivElement | null>;
  appearance: "brand" | "sparkling";
  label: string;
  detail?: string;
  icon: ReactNode;
  children?: ReactNode;
  opensDialog?: boolean;
  onClick: () => void;
}) {
  const id = useId();
  return (
    <div className={styles.frame} ref={frame} data-launch-style={appearance}>
      <CheckInCardBorder palette="violet-fuchsia" />
      <button
        className={cn(
          "intake-log-card",
          frameStyles.card,
          frameStyles.checkInBands,
          controlStyles.primaryLayout,
          styles.button,
        )}
        data-launch-face
        data-intake-launch={appearance === "brand" || undefined}
        type="button"
        onClick={onClick}
        aria-labelledby={id}
        aria-describedby={detail ? id + "-detail" : undefined}
        aria-haspopup={opensDialog ? "dialog" : undefined}
      >
        {children}
        <span className="intake-primary-row">
          <span className={cn("intake-primary-copy", styles.copy)}>
            <span className="intake-primary-label">
              {icon}
              <span id={id}>{label}</span>
            </span>
            {detail && (
              <>
                <span className="intake-primary-dot" aria-hidden="true">
                  ·
                </span>
                <span id={id + "-detail"} className="intake-primary-aside">
                  {detail}
                </span>
              </>
            )}
          </span>
          <span
            className={cn("intake-primary-next", styles.arrow)}
            aria-hidden="true"
          >
            <ArrowRight className={styles.actionGlyph} />
          </span>
        </span>
      </button>
    </div>
  );
}
