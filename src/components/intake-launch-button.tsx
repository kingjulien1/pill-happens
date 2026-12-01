"use client";

import { useId, type CSSProperties } from "react";
import { ArrowRight, LoaderCircle, Save } from "lucide-react";
import { CheckInCardBorder } from "@/components/check-in-card-border";
import { useVisibleMotion } from "@/components/use-visible-motion";
import type { AppThemeHex } from "@/lib/app-theme";
import { intakeLaunchInk } from "@/lib/today-control-paint";
import { cn } from "@/lib/utils";
import frameStyles from "./card-frame.module.css";
import controlStyles from "./today-controls.module.css";
import { IntakeHeart } from "./intake-heart";
import styles from "./intake-launch-button.module.css";

type IntakeButtonProps =
  | { action?: never; face: AppThemeHex; onClick: () => void }
  | {
      action: "create" | "edit";
      face: AppThemeHex;
      pending: boolean;
      disabled: boolean;
      describedBy: string;
    }
  | {
      action: "check-in";
      face: AppThemeHex;
      pending: boolean;
      disabled: boolean;
      describedBy?: string;
    };

export function IntakeLaunchButton(props: IntakeButtonProps) {
  const ref = useVisibleMotion<HTMLDivElement>(true);
  const id = useId();
  const submit = "pending" in props;
  const pending = submit && props.pending;
  const checkIn = props.action === "check-in";
  const ink = checkIn ? undefined : intakeLaunchInk(props.face);
  const label = pending
    ? "Saving…"
    : !submit
      ? "Log Intake"
      : props.action === "edit"
        ? "Save Edits"
        : checkIn
          ? "Save Check-In"
          : "Save Intake";
  const aside = !submit
    ? "Pill me in"
    : props.action === "edit"
      ? "Update!"
      : checkIn
        ? "Keep it!"
        : "Log it!";
  return (
    <div
      className={styles.frame}
      ref={ref}
      data-check-in-theme={checkIn || undefined}
    >
      <CheckInCardBorder palette={checkIn ? "indigo-bloom" : "sky-indigo"} />
      <button
        className={cn(
          "intake-log-card",
          frameStyles.card,
          frameStyles.checkInBands,
          controlStyles.primaryLayout,
          styles.button,
        )}
        data-intake-launch={!checkIn || undefined}
        data-check-in-launch={checkIn || undefined}
        data-intake-submit={(submit && !checkIn) || undefined}
        data-dark-face={ink?.darkFace || undefined}
        style={
          checkIn
            ? ({ "--goal-face": props.face } as CSSProperties)
            : ({
                backgroundColor: props.face,
                "--launch-secondary": ink?.secondary,
              } as CSSProperties)
        }
        type={submit ? "submit" : "button"}
        disabled={submit && props.disabled}
        aria-busy={pending || undefined}
        onClick={submit ? undefined : props.onClick}
        aria-labelledby={id}
        aria-describedby={[
          pending ? undefined : id + "-detail",
          submit ? props.describedBy : undefined,
        ]
          .filter(Boolean)
          .join(" ")}
        aria-haspopup={submit ? undefined : "dialog"}
      >
        {checkIn && <span className={styles.checkInWash} aria-hidden="true" />}
        <span
          data-card-rim-detail
          className={frameStyles.detailRim}
          aria-hidden="true"
        />
        <span className="intake-primary-row">
          <span className={cn("intake-primary-copy", styles.copy)}>
            <span className="intake-primary-label">
              {pending ? (
                <LoaderCircle
                  aria-hidden="true"
                  size={26}
                  className="motion-safe:animate-spin"
                />
              ) : checkIn ? (
                <Save aria-hidden="true" size={26} strokeWidth={2.75} />
              ) : (
                <IntakeHeart />
              )}
              <span id={id}>{label}</span>
            </span>
            {!pending && (
              <>
                <span className="intake-primary-dot" aria-hidden="true">
                  ·
                </span>
                <span id={id + "-detail"} className="intake-primary-aside">
                  {aside}
                </span>
              </>
            )}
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
