"use client";

import { useId, type CSSProperties } from "react";
import { ArrowRight, Heart, HeartPulse } from "lucide-react";
import { CheckInCardBorder } from "@/components/check-in-card-border";
import { useVisibleMotion } from "@/components/use-visible-motion";
import type { AppThemeHex } from "@/lib/app-theme";
import { intakeLaunchInk } from "@/lib/today-control-paint";
import { cn } from "@/lib/utils";
import frameStyles from "./card-frame.module.css";
import controlStyles from "./today-controls.module.css";
import heartbeat from "./intake-heartbeat.module.css";
import styles from "./intake-launch-button.module.css";

export function IntakeLaunchButton({
  onClick,
  face,
}: {
  onClick: () => void;
  face: AppThemeHex;
}) {
  const ref = useVisibleMotion<HTMLDivElement>(true);
  const id = useId();
  const { darkFace, secondary } = intakeLaunchInk(face);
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
        data-dark-face={darkFace || undefined}
        style={
          {
            backgroundColor: face,
            "--launch-secondary": secondary,
          } as CSSProperties
        }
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
              <span className={heartbeat.heart} aria-hidden="true">
                <Heart className={heartbeat.glyph} strokeWidth={3.85} />
                <HeartPulse className={heartbeat.signal} strokeWidth={3.85}>
                  <circle
                    className={heartbeat.traceTip}
                    cx="18.23"
                    cy="13"
                    r="1"
                    strokeWidth="1.2"
                  />
                  <path
                    className={heartbeat.beatMarks}
                    d="m1.25 4.4-1.6-1.1m4.1-.75-.6-1.65"
                    strokeWidth="1.35"
                  />
                </HeartPulse>
              </span>
              <span id={id}>Log Intake</span>
            </span>
            <span className="intake-primary-dot" aria-hidden="true">
              ·
            </span>
            <span id={id + "-detail"} className="intake-primary-aside">
              Pill me in
            </span>
          </span>
          <span
            className={cn("intake-primary-next", styles.arrow)}
            aria-hidden="true"
          >
            <ArrowRight strokeWidth={2.6} />
          </span>
        </span>
      </button>
    </div>
  );
}
