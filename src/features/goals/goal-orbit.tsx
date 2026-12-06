"use client";

import { useVisibleMotion } from "@/hooks/use-visible-motion";
import styles from "./day-goals.module.css";

export function GoalOrbit({
  viewport = "full",
}: {
  /** A launcher tracks both of its icons on the button itself. */
  viewport?: "full" | "above-intake-dock" | false;
}) {
  const badge = useVisibleMotion<HTMLSpanElement>(
    viewport !== false,
    viewport || "full",
  );
  return (
    <span className={styles.orbitBadge} ref={badge}>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
      >
        <g className={styles.target}>
          <path className={styles.upperArc} d="M3.3 9.7a9 9 0 0 1 11-6.4" />
          <path className={styles.lowerArc} d="M20.7 14.3a9 9 0 0 1-11 6.4" />
          <circle className={styles.beacon} cx="12" cy="12" r="2.7" />
          <path className={styles.check} pathLength="1" d="m7.9 12.2 2.8 2.8 5.7-6" />
          <circle className={styles.ripple} cx="12" cy="12" r="5" strokeWidth="1.15" />
        </g>
      </svg>
    </span>
  );
}
