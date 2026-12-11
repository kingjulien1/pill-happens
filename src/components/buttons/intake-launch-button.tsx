"use client";

import { useId } from "react";
import { ArrowRight } from "lucide-react";
import { CheckInCardBorder } from "@/features/check-ins/check-in-card-border";
import { useVisibleMotion } from "@/hooks/use-visible-motion";
import type { AppThemeHex } from "@/lib/app-theme";
import { cn } from "@/lib/utils";
import frameStyles from "@/features/medications/cards/card-frame.module.css";
import controlStyles from "@/components/layout/today-controls.module.css";
import { SecondaryIntakeButton } from "./secondary-intake-button";
import { IntakeEncouragement } from "./intake-encouragement";
import { IntakeStarField, type IntakeStarSettings } from "./intake-star-field";
import { IntakeHeart } from "./intake-heart";
import styles from "./intake-launch-button.module.css";

type IntakeButtonProps =
  | ({
      action?: never;
      face: AppThemeHex;
      onClick: () => void;
    } & IntakeStarSettings)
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

function PrimaryIntakeButton({
  onClick,
  starScale,
  starIntervalMs,
}: Extract<IntakeButtonProps, { action?: never }>) {
  const ref = useVisibleMotion<HTMLDivElement>(true);
  const id = useId();
  return (
    <>
      <div className={styles.frame} ref={ref} data-heart-action="">
        <CheckInCardBorder palette="violet-fuchsia" />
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
          <IntakeStarField
            frame={ref}
            starScale={starScale}
            starIntervalMs={starIntervalMs}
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
      <IntakeEncouragement />
    </>
  );
}

export function IntakeSaveButton(
  props: Extract<IntakeButtonProps, { action: "create" | "edit" }>,
) {
  return <IntakeLaunchButton {...props} />;
}
