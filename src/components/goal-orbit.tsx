"use client";

import { useVisibleMotion } from "./use-visible-motion";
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
        <circle
          className={styles.echo}
          cx="12"
          cy="12"
          r="3.6"
          strokeWidth="1.1"
        />
        <g className={styles.leadingArm}>
          <path pathLength="100" d="M20.341 6.484A10 10 0 0 1 10.266 21.85" />
          <circle cx="19" cy="5" r="2" />
        </g>
        <g className={styles.followingArm}>
          <path pathLength="100" d="M3.659 17.516A10 10 0 0 1 13.74 2.152" />
          <circle cx="5" cy="19" r="2" />
        </g>
        <circle className={styles.core} cx="12" cy="12" r="3" />
      </svg>
    </span>
  );
}
