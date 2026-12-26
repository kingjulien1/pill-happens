"use client";

import type { ComponentProps } from "react";
import styles from "./animated-lock-button.module.css";

/** One reversible stroke links the latch, face and rim for both lock controls. */
export function AnimatedLockButton({
  unlocked,
  className = "",
  ...props
}: ComponentProps<"button"> & { unlocked: boolean }) {
  return (
    <button
      {...props}
      type="button"
      className={styles.button + " " + className}
      data-unlocked={unlocked}
      aria-pressed={props["aria-pressed"] ?? !unlocked}
    >
      <svg
        className={styles.rim}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="20" cy="20" r="18.7" className={styles.track} />
        <circle
          cx="20"
          cy="20"
          r="18.7"
          pathLength="1"
          className={styles.sweep}
        />
      </svg>
      <svg
        className={styles.lock}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path
          className={styles.shackle}
          pathLength="1"
          d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3"
        />
        <rect x="4" y="10.5" width="16" height="11" rx="3" />
        <path d="M12 15v2.2" />
      </svg>
    </button>
  );
}
