"use client";

import { History } from "lucide-react";
import { DraftLockEquation } from "./draft-lock-equation";
import { ClockTime } from "./timing-values";
import { useRuleClock } from "./use-rule-clock";
import {
  intervalText,
  afterInstant,
  type LockPreview,
  type TimingWindow,
} from "./timing-rules";
import styles from "./timing-status.module.css";

export function TimingReadout({
  projectionHistory,
  name,
  projection,
  now,
  zone,
}: {
  projectionHistory: readonly TimingWindow[];
  name: string;
  projection?: LockPreview;
  now: number;
  zone: string;
}) {
  const clock = useRuleClock(projection?.clears ?? 0, now);
  const position = projection ? afterInstant(projectionHistory, projection.at) : 0;
  const previous = projectionHistory[position - 1];
  const next = projectionHistory[position];
  // For a backdated entry, a later log inside the proposed lock takes priority.
  const overlapsNext = projection && next && next.at < projection.clears;
  const neighbor = overlapsNext ? next : previous;

  return (
    <div className={styles.readout} data-timing-readout>
      {projection && (
        <div className={styles.logContext}>
          <History aria-hidden="true" size={17} strokeWidth={2.4} />
          <strong title={neighbor?.entry.medicationName}>{overlapsNext ? "Next overlapping log of " : previous ? "Previous log of " : "First log for this rule"}{neighbor?.entry.medicationName}</strong>
          {neighbor && <span className={styles.neighborTime}>
            <ClockTime at={neighbor.at} zone={zone} /> / {intervalText(Math.floor(Math.abs(now - neighbor.at) / 60000))} {neighbor.at > now ? "from now" : "ago"}
          </span>}
        </div>
      )}
      {projection ? (
        <DraftLockEquation
          history={projectionHistory}
          projection={projection}
          clock={clock}
          zone={zone}
          name={name}
        />
      ) : (
        <p className={styles.source}>
          Set an amount and time to preview the lock.
        </p>
      )}

    </div>
  );
}
