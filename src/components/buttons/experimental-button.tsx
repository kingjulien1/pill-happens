"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import {
  BrandingOutlined,
  intakeBrandSize,
  intakeBrandStroke,
} from "@/components/icons/branding-outlined";
import styles from "./experimental-button.module.css";

export function ExperimentalButton({
  todayCount,
  onClick,
  describedBy,
}: {
  todayCount: number;
  describedBy?: string;
  onClick: () => void;
}) {
  return (
    <IntakeActionButton
      launcher
      type="button"
      data-intake-launch
      aria-haspopup="dialog"
      aria-describedby={describedBy}
      onClick={onClick}
      detail={<>we’re at <b>{todayCount}</b> loggies</>}
    >
      Lil’ Log
    </IntakeActionButton>
  );
}

/** Shared launch and submit face. */
export function IntakeActionButton({
  children,
  detail,
  disabled,
  showLockBadge,
  launcher,
  "aria-describedby": describedBy,
  ...props
}: Omit<ComponentProps<"button">, "className"> & { detail?: ReactNode; showLockBadge?: boolean; launcher?: boolean }) {
  const id = useId();
  return (
    <button
      {...props}
      data-daily-action-face={launcher || undefined}
      className={launcher ? styles.launch : styles.button}
      disabled={disabled}
      aria-labelledby={id}
      aria-describedby={[detail && id + "-detail", describedBy].filter(Boolean).join(" ") || undefined}
    >
      {showLockBadge && (
        <span className={styles.lockBadge} aria-hidden="true"><LockKeyhole /></span>
      )}
      <span className={styles.copy}>
        <strong id={id} className={styles.title}>
          <BrandingOutlined size={intakeBrandSize} strokeWidth={intakeBrandStroke} />
          {children}
        </strong>
        {detail && (
          <>
            <span aria-hidden="true" className={styles.dot}>·</span>
            <span className={styles.note} id={id + "-detail"}>{detail}</span>
          </>
        )}
      </span>
      <ArrowRight className={styles.arrow} aria-hidden="true" />
    </button>
  );
}
