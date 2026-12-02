"use client";

import { useId, type CSSProperties } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  ListChecks,
  LoaderCircle,
  Save,
} from "lucide-react";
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
  "check-in": ["Save Check-In", "Keep it!"],
  report: ["Apply Readings", "Night filed"],
  "resume-report": ["Resume review", ""],
} as const;

export function IntakeLaunchButton(props: IntakeButtonProps) {
  const ref = useVisibleMotion<HTMLDivElement>(true);
  const id = useId();
  const submit = "pending" in props;
  const pending = submit && props.pending;
  const report = props.action === "report";
  const resume = props.action === "resume-report";
  const checkIn = props.action === "check-in" || report;
  const ink = checkIn ? undefined : intakeLaunchInk(props.face);
  const action = props.action ?? "log";
  const label = pending ? "Saving…" : buttonCopy[action][0];
  const aside = resume ? props.detail : buttonCopy[action][1];
  return (
    <div
      className={styles.frame}
      ref={ref}
      data-report-action={report ? "apply" : resume ? "resume" : undefined}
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
        disabled={"disabled" in props && props.disabled}
        data-sleep-apply={report || undefined}
        aria-busy={pending || undefined}
        onClick={submit ? undefined : props.onClick}
        aria-labelledby={id}
        aria-describedby={[
          !pending && aside ? id + "-detail" : undefined,
          submit ? props.describedBy : undefined,
        ]
          .filter(Boolean)
          .join(" ")}
        aria-haspopup={submit || report ? undefined : "dialog"}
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
              ) : report ? (
                <ListChecks aria-hidden="true" size={26} strokeWidth={2.75} />
              ) : resume ? (
                <BookOpenCheck aria-hidden="true" size={19} strokeWidth={2.4} />
              ) : checkIn ? (
                <Save aria-hidden="true" size={26} strokeWidth={2.75} />
              ) : (
                <IntakeHeart />
              )}
              <span id={id}>{label}</span>
            </span>
            {!pending && aside && (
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
