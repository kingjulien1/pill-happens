"use client";

import { brandPockets } from "@/lib/design/brand-artwork";
import { useVisibleMotion } from "@/hooks/use-visible-motion";
import type { AppThemeHex } from "@/lib/app-theme";
import { LaunchButtonSurface } from "./launch-button-surface";
import { SecondaryIntakeButton } from "./secondary-intake-button";
import { IntakeEncouragement } from "./intake-encouragement";
import styles from "./intake-launch-button.module.css";

type IntakeButtonProps =
  | {
      action?: never;
      face: AppThemeHex;
      onClick: () => void;
    }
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

function PrimaryIntakeButton({ onClick }: { onClick: () => void }) {
  const frame = useVisibleMotion<HTMLDivElement>(true);
  return (
    <>
      <LaunchButtonSurface
        frame={frame}
        appearance="brand"
        opensDialog
        onClick={onClick}
        label={buttonCopy.log[0]}
        detail={buttonCopy.log[1]}
        icon={
          <svg
            className={styles.brandOutline}
            viewBox="-8 -8 144 144"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinejoin="round"
          >
            {brandPockets.map(({ path }) => (
              <path key={path} d={path} />
            ))}
          </svg>
        }
      />
      <IntakeEncouragement />
    </>
  );
}

export function IntakeSaveButton(
  props: Extract<IntakeButtonProps, { action: "create" | "edit" }>,
) {
  return <IntakeLaunchButton {...props} />;
}
