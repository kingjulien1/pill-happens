"use client";

import { afterInstant, type TimingWindow } from "./timing-rules";
import { useRuleClock } from "./use-rule-clock";
import styles from "./timing-status.module.css";

export function elapsedLabel(ms: number) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

/** Use saved entries only. A future or unsaved intake cannot start the current lock. */
export function useCurrentLock(
  windows: readonly TimingWindow[] | undefined,
  now: number,
) {
  const clock = useRuleClock(windows?.at(-1)?.clears ?? 0, now);
  const index = windows ? afterInstant(windows, clock) - 1 : -1;
  const latest = windows?.[index];
  return {
    currentDeadline: latest?.clears,
    remaining: Math.max(0, (latest?.clears ?? clock) - clock),
  };
}

export function CurrentLock({ remaining }: { remaining: number }) {
  return (
    <strong className={styles.currentLock} data-current-lock>
      <span className="sr-only">Time left: </span>
      {elapsedLabel(Math.ceil(remaining / 1000) * 1000)}
    </strong>
  );
}
