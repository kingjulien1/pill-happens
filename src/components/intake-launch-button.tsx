"use client";

import { useId, type CSSProperties } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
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
      pending: boolean;
      disabled: boolean;
      describedBy: string;
    };

export function IntakeLaunchButton(props: IntakeButtonProps) {
  const ref = useVisibleMotion<HTMLDivElement>(true);
  const id = useId();
  const submit = "pending" in props;
  const pending = submit && props.pending;
  const ink = !submit ? intakeLaunchInk(props.face) : undefined;
  const label = pending
    ? "Saving…"
    : !submit
      ? "Log Intake"
      : props.action === "edit"
        ? "Save Edits"
        : "Save Intake";
  const aside = !submit
    ? "Pill me in"
    : props.action === "edit"
      ? "Update!"
      : "Log it!";
  return (
    <div className={styles.frame} ref={ref} data-action={props.action}>
      <CheckInCardBorder palette={submit ? "amber-citrus" : "sky-indigo"} />
      <button
        className={cn(
          "intake-log-card",
          frameStyles.card,
          frameStyles.checkInBands,
          controlStyles.primaryLayout,
          styles.button,
        )}
        data-intake-launch
        data-intake-submit={submit || undefined}
        data-dark-face={ink?.darkFace || undefined}
        style={
          {
            backgroundColor: submit ? undefined : props.face,
            "--launch-secondary": ink?.secondary,
          } as CSSProperties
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
