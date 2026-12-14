"use client";

import { useVisibleMotion } from "@/hooks/use-visible-motion";
import { IntakeHeart } from "./intake-heart";
import { IntakeStarField, type IntakeStarSettings } from "./intake-star-field";
import { LaunchButtonSurface } from "./launch-button-surface";

/** The original heart and star-field action. Decoration pauses when out of view. */
export function SparklingButton({
  label = "Log Intake",
  detail = "Pill me in",
  opensDialog,
  onClick,
  ...stars
}: IntakeStarSettings & {
  label?: string;
  detail?: string;
  opensDialog?: boolean;
  onClick: () => void;
}) {
  const frame = useVisibleMotion<HTMLDivElement>(true);
  return (
    <LaunchButtonSurface
      frame={frame}
      appearance="sparkling"
      label={label}
      detail={detail}
      icon={<IntakeHeart />}
      opensDialog={opensDialog}
      onClick={onClick}
    >
      <IntakeStarField frame={frame} {...stars} />
    </LaunchButtonSurface>
  );
}
