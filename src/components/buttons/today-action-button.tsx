"use client";

import type { CSSProperties } from "react";
import {
  PrimaryButton,
  type PrimaryButtonProps,
} from "./primary-button";
import { TODAY_CONTROL_PAINT } from "@/lib/design/today-control-paint";
import { INTAKE_ACTION_GEOMETRY } from "@/lib/design/action-button-system";
import { cn } from "@/lib/utils";
import styles from "@/components/layout/today-controls.module.css";

/** Card-sized satin action. Native semantics and content stay with the caller. */
export function TodayActionButton({
  className,
  style,
  radius = INTAKE_ACTION_GEOMETRY.radius,
  surface = "solid",
  ...props
}: PrimaryButtonProps) {
  const paint = {
    ...TODAY_CONTROL_PAINT,
    height: INTAKE_ACTION_GEOMETRY.height,
    minHeight: INTAKE_ACTION_GEOMETRY.height,
  } as CSSProperties;
  return (
    <PrimaryButton
      {...props}
      radius={radius}
      surface={surface}
      rim={false}
      gpuRim={false}
      data-control-style="satin"
      className={
        typeof className === "function"
          ? (state) => cn(styles.action, styles.primaryLayout, className(state))
          : cn(styles.action, styles.primaryLayout, className)
      }
      style={
        typeof style === "function"
          ? (state) => ({ ...paint, ...style(state) })
          : { ...paint, ...style }
      }
    />
  );
}
