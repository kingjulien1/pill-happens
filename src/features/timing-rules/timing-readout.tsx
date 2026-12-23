"use client";

import { History } from "lucide-react";
import { DraftLockEquation } from "./draft-lock-equation";
import { ClockTime, fixedDuration } from "./timing-values";
import { useRuleClock } from "./use-rule-clock";
import {
  afterInstant,
  type LockPreview,
  type TimingRule,
  type TimingWindow,
} from "./timing-rules";
import styles from "./timing-status.module.css";

export function TimingReadout({
  projectionHistory,
  historyRule,
  name,
  projection,
  now,
  zone,
}: {
  projectionHistory: readonly TimingWindow[];
  historyRule: TimingRule;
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
          <History aria-hidden="true" size={17} />
          <span>
            <strong>{overlapsNext ? "Next log inside this lock" : previous ? "Previous matching log" : "First log for this rule"}</strong>
            {neighbor && <small>{neighbor.entry.medicationName}</small>}
          </span>
          {neighbor && <ClockTime at={neighbor.at} zone={zone} showDay />}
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
      <p className={styles.ruleNote}>
        <span>{name}</span> locks for up to{" "}
        <strong>{fixedDuration(historyRule.minutes * 60_000)}</strong> per
        entry.
      </p>
    </div>
  );
}
