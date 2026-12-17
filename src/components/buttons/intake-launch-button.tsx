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
    };

const buttonCopy = {
  log: ["Log Intake", "Pill me in"],
  report: ["Apply Readings", "Night filed"],
} as const;

export function IntakeLaunchButton(props: IntakeButtonProps) {
  if (!props.action) return <PrimaryIntakeButton {...props} />;

  const [label, detail] = buttonCopy.report;

  return (
    <SecondaryIntakeButton
      type="button"
      face={props.face}
      detail={detail}
      disabled={props.disabled}
      onClick={props.onClick}
      data-check-in-launch
      data-sleep-apply
    >
      {label}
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
