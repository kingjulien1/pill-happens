"use client";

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
        <svg
          className={styles.brand}
          viewBox="-8 -8 144 144"
          fill="none"
          stroke="currentColor"
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Trace the perimeter once. Each pocket shares one seam with its neighbor. */}
          <path d="M64 22 C37 -5 7 3 6 28 C5 40 14 51 23 63 C-4 86 0 119 25 123 C40 126 53 114 64 104 C90 132 120 127 123 102 C125 89 114 76 105 63 C132 39 127 8 103 5 C87 2 75 12 64 22 Z" />
          {[0, 90, 180, 270].map((turn) => (
            <path
              key={turn}
              transform={`rotate(${turn} 64 63)`}
              d="M64 22 C83 40 94 69 70 66 Q67 65 64 63"
            />
          ))}
        </svg>
        <span aria-hidden="true">/</span>
        <small>{todayCount} today</small>
      </span>
    </button>
  );
}
