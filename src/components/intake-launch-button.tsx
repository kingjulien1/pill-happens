"use client";

import { useId } from "react";
import { ArrowRight, HeartPulse } from "lucide-react";
import { IntakeLogSymbol } from "@/components/intake-log-symbol";
import { CheckInCardBorder } from "@/components/check-in-card-border";
import { useVisibleMotion } from "@/components/use-visible-motion";
import {
  getMedicationColor,
  type MedicationColor,
} from "@/lib/medication-appearance";
import { colorContrast, mixAppColors } from "@/lib/app-theme";
import { cn } from "@/lib/utils";
import frameStyles from "./card-frame.module.css";
import controlStyles from "./today-controls.module.css";
import heartbeat from "./intake-heartbeat.module.css";
import styles from "./intake-launch-button.module.css";

export function IntakeLaunchButton({
  onClick,
  ritalinColor,
}: {
  onClick: () => void;
  ritalinColor?: MedicationColor;
}) {
  const ref = useVisibleMotion<HTMLDivElement>(true);
  const id = useId();
  const rim = getMedicationColor(ritalinColor ?? "tw-zinc-300").hex;
  const face = mixAppColors(rim, "#ffffff", 0.67);
  return (
    <div className={styles.frame} ref={ref}>
      <CheckInCardBorder palette="sky-indigo" />
      <button
        className={cn(
          "intake-log-card",
          frameStyles.card,
          frameStyles.checkInBands,
          controlStyles.primaryLayout,
          styles.button,
        )}
        data-intake-launch
        data-dark-face={colorContrast(face, "#000000") < 4.5 || undefined}
        style={{ backgroundColor: face }}
        type="button"
        onClick={onClick}
        aria-labelledby={id}
        aria-describedby={id + "-detail"}
        aria-haspopup="dialog"
      >
        <span
          data-card-rim-detail
          className={frameStyles.detailRim}
          aria-hidden="true"
        />
        <span className="intake-primary-row">
          <span className={cn("intake-primary-copy", styles.copy)}>
            <span className="intake-primary-label">
              <IntakeLogSymbol
                variant="layers-arrow-up"
                className={styles.mark}
              />
              <span id={id}>Log Intake</span>
            </span>
            <span className="intake-primary-dot" aria-hidden="true">
              ·
            </span>
            <span id={id + "-detail"} className="intake-primary-aside">
              Pill me in.
            </span>
            <span className={heartbeat.heart} aria-hidden="true">
              <HeartPulse className={heartbeat.glyph} strokeWidth={3.3} />
              <HeartPulse className={heartbeat.signal} strokeWidth={3.3} />
            </span>
          </span>
          <span
            className={cn("intake-primary-next", styles.arrow)}
            aria-hidden="true"
          >
            <ArrowRight size={23} strokeWidth={2.6} />
          </span>
        </span>
      </button>
    </div>
  );
}
