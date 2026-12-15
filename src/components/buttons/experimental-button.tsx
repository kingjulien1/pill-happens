"use client";

import { ArrowRight } from "lucide-react";
import { IntakeLogSymbol } from "./intake-log-symbol";
import styles from "./experimental-button.module.css";

export function ExperimentalButton({
  todayCount,
  onClick,
}: {
  todayCount: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.button}
      data-intake-launch
      aria-haspopup="dialog"
      onClick={onClick}
    >
      <IntakeLogSymbol className={styles.symbol} />
      <span className={styles.label}>
        <strong>Log an Intake</strong>
        <span aria-hidden="true">/</span>
        <small>{todayCount} today</small>
      </span>
      <ArrowRight className={styles.arrow} aria-hidden="true" />
    </button>
  );
}
