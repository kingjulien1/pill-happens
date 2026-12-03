"use client";

import { useId, type CSSProperties } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  ListChecks,
  HeartPulse,
  Stamp,
} from "lucide-react";
import { CheckInCardBorder } from "@/components/check-in-card-border";
import { useVisibleMotion } from "@/components/use-visible-motion";
import type { AppThemeHex } from "@/lib/app-theme";
import { intakeLaunchInk } from "@/lib/today-control-paint";
import { cn } from "@/lib/utils";
import frameStyles from "./card-frame.module.css";
import controlStyles from "./today-controls.module.css";
import { SecondaryIntakeButton } from "./secondary-intake-button";
import { IntakeHeart } from "./intake-heart";
import styles from "./intake-launch-button.module.css";

type IntakeButtonProps =
  | { action?: never; face: AppThemeHex; onClick: () => void }
  | {
      action: "report" | "resume-report";
      face: AppThemeHex;
      onClick: () => void;
      disabled: boolean;
      detail?: string;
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
  "resume-report": ["Resume review", ""],
} as const;

const dialogIcons = {
  edit: HeartPulse,
  create: HeartPulse,
  "check-in": Stamp,
  report: ListChecks,
  "resume-report": BookOpenCheck,
} as const;

export function IntakeLaunchButton(props: IntakeButtonProps) {
  if (!props.action) return <PrimaryIntakeButton {...props} />;

  const submit = "pending" in props;
  const pending = submit && props.pending;
  const resume = props.action === "resume-report";
  const report = props.action === "report";
  const checkIn = props.action === "check-in";
  const Icon = dialogIcons[props.action];
  const [label, detail] = buttonCopy[props.action];

  return (
    <SecondaryIntakeButton
      type={submit ? "submit" : "button"}
      face={props.face}
      icon={<Icon />}
      detail={resume ? props.detail : detail}
      disabled={props.disabled}
      pending={pending}
      onClick={submit ? undefined : props.onClick}
      aria-haspopup={resume ? "dialog" : undefined}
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
  face,
  onClick,
}: Extract<IntakeButtonProps, { action?: never }>) {
  const ref = useVisibleMotion<HTMLDivElement>(true);
  const id = useId();
  const ink = intakeLaunchInk(face);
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
        data-dark-face={ink.darkFace || undefined}
        style={
          {
            backgroundColor: face,
            "--launch-secondary": ink.secondary,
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
