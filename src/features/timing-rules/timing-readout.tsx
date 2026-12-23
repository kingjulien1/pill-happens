"use client";

import { ClearedStatus } from "./cleared-status";
import { DraftLockEquation } from "./draft-lock-equation";
import { ClockTime, fixedDuration } from "./timing-values";
import { useRuleClock } from "./use-rule-clock";
import {
  afterInstant,
  type LockPreview,
  type TimingRule,
  type TimingWindow,
} from "./timing-rules";
import { activeSelectionLock } from "./calculation/selection-locks";
import { clearedHistory } from "./calculation/readout-history";
import styles from "./timing-status.module.css";

export function TimingReadout({
  history,
  projectionHistory,
  historyRule,
  matching,
  name,
  projection,
  now,
  zone,
}: {
  history: readonly TimingWindow[];
  projectionHistory: readonly TimingWindow[];
  historyRule: TimingRule;
  matching: Parameters<typeof activeSelectionLock>[0];
  name: string;
  projection?: LockPreview;
  now: number;
  zone: string;
}) {
  const clock = useRuleClock(
    matching.reduce(
      (until, series) => Math.max(until, series.entries.at(-1)?.clears ?? 0),
      projection?.clears ?? 0,
    ),
    now,
  );
  const end = afterInstant(history, clock);
  const latest = history[end - 1];
  const active = latest && latest.clears > clock;
  const recent = clearedHistory(
    history,
    clock,
    Boolean(activeSelectionLock(matching, clock)),
  );
  return (
    <div className={styles.readout} data-timing-readout>
      {active ? (
        <p className={styles.source}>
          Latest matching log <ClockTime at={latest.at} zone={zone} />
          {historyRule.scope !== "medication" && (
            <> · {latest.entry.medicationName}</>
          )}
          . Time still locked at the draft time carries forward.
        </p>
      ) : recent.length ? (
        <div className={styles.history}>
          {recent.map(({ entry, at, clears }) => (
            <ClearedStatus key={entry.id} takenAt={at} name={entry.medicationName}
              clears={clears} now={clock} zone={zone} />
          ))}
        </div>
      ) : !latest ? (
        <p className={styles.source}>No earlier logs for this rule.</p>
      ) : null}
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
