"use client";

import { brandPockets } from "@/lib/design/brand-artwork";
import { useVisibleMotion } from "@/hooks/use-visible-motion";
import type { AppThemeHex } from "@/lib/app-theme";
import { LaunchButtonSurface } from "./launch-button-surface";
import { IntakeEncouragement } from "./intake-encouragement";
import styles from "./intake-launch-button.module.css";

export function IntakeLaunchButton({ onClick }: { face: AppThemeHex; onClick: () => void }) {
  const frame = useVisibleMotion<HTMLDivElement>(true);
  return (
    <>
      <LaunchButtonSurface
        frame={frame}
        appearance="brand"
        opensDialog
        onClick={onClick}
        label="Log Intake"
        detail="Pill me in"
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
