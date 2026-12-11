"use client";

import { useId, useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { CheckInCardBorder } from "@/features/check-ins/check-in-card-border";
import { useVisibleMotion } from "@/hooks/use-visible-motion";
import type { AppThemeHex } from "@/lib/app-theme";
import { cn } from "@/lib/utils";
import frameStyles from "@/features/medications/cards/card-frame.module.css";
import controlStyles from "@/components/layout/today-controls.module.css";
import { SecondaryIntakeButton } from "./secondary-intake-button";
import { IntakeHeart } from "./intake-heart";
import styles from "./intake-launch-button.module.css";

type IntakeButtonProps =
  | { action?: never; face: AppThemeHex; onClick: () => void }
  | {
      action: "report";
      face: AppThemeHex;
      onClick: () => void;
      disabled: boolean;
    }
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

const buttonCopy = {
  log: ["Log Intake", "Pill me in"],
  edit: ["Save Edits", "Update!"],
  create: ["Save Intake", "Log it!"],
  "check-in": ["Save Check-In", "Seal it"],
  report: ["Apply Readings", "Night filed"],
} as const;

export function IntakeLaunchButton(props: IntakeButtonProps) {
  if (!props.action) return <PrimaryIntakeButton {...props} />;

  const submit = "pending" in props;
  const pending = submit && props.pending;
  const report = props.action === "report";
  const checkIn = props.action === "check-in";
  const [label, detail] = buttonCopy[props.action];

  return (
    <SecondaryIntakeButton
      type={submit ? "submit" : "button"}
      face={props.face}
      detail={detail}
      disabled={props.disabled}
      pending={pending}
      onClick={submit ? undefined : props.onClick}
      aria-describedby={submit ? props.describedBy : undefined}
      data-intake-submit={(submit && !checkIn) || undefined}
      data-check-in-launch={checkIn || report || undefined}
      data-sleep-apply={report || undefined}
    >
      {pending ? "Saving…" : label}
    </SecondaryIntakeButton>
  );
}

// Keep each glint in the empty padding above or below the centered content.
function placeGlint(star: HTMLSpanElement) {
  star.style.left = 9 + Math.random() * 82 + "%";
  star.style.top = Math.random() < 0.5 ? "10px" : "calc(100% - 10px)";
  star.style.setProperty("--glint-period", 2.8 + Math.random() * 3.2 + "s");
}

function PrimaryIntakeButton({
  onClick,
}: Extract<IntakeButtonProps, { action?: never }>) {
  const ref = useVisibleMotion<HTMLDivElement>(true);
  const id = useId();
  const glint = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (glint.current) placeGlint(glint.current);
  }, []);
  return (
    <div className={styles.frame} ref={ref} data-heart-action="">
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
        <span
          aria-hidden="true"
          ref={glint}
          className={styles.glint}
          onAnimationIteration={(event) => placeGlint(event.currentTarget)}
        />
        <span className="intake-primary-row">
          <span className={cn("intake-primary-copy", styles.copy)}>
            <span className="intake-primary-label">
              <IntakeHeart />
              <span id={id}>{buttonCopy.log[0]}</span>
            </span>
            <span className="intake-primary-dot" aria-hidden="true">
              ·
            </span>
            <span id={id + "-detail"} className="intake-primary-aside">
              {buttonCopy.log[1]}
            </span>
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

export function IntakeSaveButton(
  props: Extract<IntakeButtonProps, { action: "create" | "edit" }>,
) {
  return <IntakeLaunchButton {...props} />;
}
