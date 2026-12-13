"use client";

import { type ReactNode } from "react";
import { LockKeyholeOpen } from "lucide-react";
import { toLocalInput } from "@/lib/domain";
import { useRuleClock } from "./use-rule-clock";
import { TimingSubjectGlyph } from "./timing-subject-glyph";
import { getMedicationColor } from "@/features/medications/lib/medication-appearance";
import type { LockPreview, TimingRule } from "./timing-rules";
import {
  readoutHistory,
  lockContribution,
  type HistoryEntry,
} from "./calculation/readout-history";
import { CurrentLock, elapsedLabel } from "./current-lock";
import styles from "./timing-status.module.css";

/** Show the configured interval for one unit, independently of the current draft quantity. */
export function TimingReadoutHeader({
  rule,
  name,
  remaining,
  medicationIcon,
  medicationColor,
}: {
  rule?: TimingRule;
  name: string;
  remaining: number;
  medicationIcon?: string;
  medicationColor?: string;
}) {
  return (
    <h3 className={styles.readoutHeader} data-timing-heading>
      <span
        className={styles.headerGlyph}
        aria-hidden="true"
        style={{
          color:
            rule && rule.scope !== "medication"
              ? undefined
              : getMedicationColor(medicationColor).hex,
        }}
      >
        <TimingSubjectGlyph
          rule={rule}
          medicationIcon={medicationIcon}
          colored
        />
      </span>
      <span className={styles.headerName} title={name}>
        {name}
      </span>
      {rule && (
        <span
          className={styles.headerNote}
          title="Configured lock for one unit"
        >
          <span aria-hidden="true">·</span>
          <strong>{elapsedLabel(rule.minutes * 60_000)}</strong>
        </span>
      )}
      <span className={styles.headerInterval}>
        {rule ? <CurrentLock remaining={remaining} /> : "No timing rule"}
      </span>
    </h3>
  );
}

/** Common status for a saved intake, a draft, and the resulting projected lock. */
function LockStatus({
  now,
  clears,
  deadline,
  added,
}: {
  now: number;
  clears: number;
  deadline?: string;
  added?: number;
}) {
  if (clears <= now)
    return (
      <span className={styles.cleared}>
        <LockKeyholeOpen aria-hidden="true" /> Cleared{" "}
        <span>
          <Duration ms={now - clears} />
        </span>
      </span>
    );
  const remaining = elapsedLabel(Math.ceil((clears - now) / 1000) * 1000);
  return (
    <span
      className={styles.status}
      title={[
        deadline,
        remaining + " left",
        added !== undefined && "+" + elapsedLabel(added) + " added",
      ]
        .filter(Boolean)
        .join(" · ")}
    >
      <span className={styles.countdown}>
        {deadline ?? remaining + " left"}
      </span>
      {added !== undefined && (
        <strong className={styles.added}>· +{elapsedLabel(added)}</strong>
      )}
    </span>
  );
}

function Duration({ ms }: { ms: number }) {
  return (
    <>
      {elapsedLabel(ms)
        .split(/(\d+)/)
        .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
    </>
  );
}

export function TimingReadout({
  history,
  historyRule,
  projection,
  now,
  zone,
}: {
  history: readonly HistoryEntry[];
  historyRule?: TimingRule;
  projection?: LockPreview;
  now: number;
  zone: string;
}) {
  // One clock serves the whole list, including the first hour of seconds after
  // clearance. Beyond that point the journal's minute clock is sufficient.
  const latest = history.at(-1);
  const until =
    Math.max(latest?.clears ?? latest?.at ?? 0, projection?.clears ?? 0) +
    3_600_000;
  const displayNow = useRuleClock(until, now);
  const rows = readoutHistory(history, displayNow);
  if (!rows.length && !projection) return null;
  const hasActiveLog = rows.some(
    ({ clears }) => clears !== undefined && clears > displayNow,
  );
  const day = toLocalInput(new Date(displayNow), zone).slice(0, 10);
  function localDeadline(at: number) {
    const local = toLocalInput(new Date(at), zone);
    return local.startsWith(day) ? local.slice(11) : local.replace("T", " ");
  }
  function row(
    key: string,
    tone: string,
    at: number,
    label: string,
    result: ReactNode,
  ) {
    const local = toLocalInput(new Date(at), zone);
    return (
      <div key={key} className={styles.timelineRow} data-tone={tone}>
        <span className="sr-only">{label}</span>
        <span className={styles.timePair}>
          <time
            dateTime={new Date(at).toISOString()}
            title={label + " · " + local.replace("T", " ")}
          >
            {local.slice(11)}
            {local.slice(0, 10) !== day && <small>{local.slice(0, 10)}</small>}
          </time>
          <span className={styles.elapsed}>
            <span aria-hidden="true">/ </span>
            {at > displayNow && "in "}
            <Duration ms={Math.abs(displayNow - at)} />
            {at <= displayNow && <span className="sr-only"> ago</span>}
          </span>
        </span>
        <span className={styles.ruleLine} aria-hidden="true" />
        <span className={styles.result}>{result}</span>
      </div>
    );
  }
  return (
    <div className={styles.readout} data-timing-readout>
      {rows.length > 0 && (
        <div className={styles.listHeading}>
          Saved logs{" "}
          <span>
            {!historyRule
              ? "Amount taken"
              : hasActiveLog
                ? "Time left · time added"
                : "Time since clearance"}
          </span>
        </div>
      )}
      {rows.map(({ entry, at, clears, previousDeadline }) =>
        row(
          "saved-" + entry.id,
          "prior",
          at,
          "Saved log · " + entry.medicationName,
          clears !== undefined && historyRule ? (
            <span className={styles.savedResult}>
              {historyRule.scope !== "medication" && (
                <span
                  className={styles.savedMedication}
                  title={entry.medicationName}
                >
                  {entry.medicationName}
                </span>
              )}
              <LockStatus
                now={displayNow}
                clears={clears}
                added={lockContribution(at, clears, previousDeadline).added}
              />
            </span>
          ) : (
            <span>
              {entry.quantity} {entry.quantity === 1 ? "unit" : "units"}
            </span>
          ),
        ),
      )}
      {projection && (
        <>
          <div className={styles.listHeading}>
            Draft if saved{" "}
            <span>
              {projection.clears > displayNow
                ? "Interval end · time added"
                : "At the selected time"}
            </span>
          </div>
          {row(
            "draft",
            "draft",
            projection.at,
            "Draft log",
            <LockStatus
              now={displayNow}
              clears={projection.clears}
              deadline={"Until " + localDeadline(projection.clears)}
              added={
                lockContribution(
                  projection.at,
                  projection.clears,
                  projection.prior?.clears,
                ).added
              }
            />,
          )}
        </>
      )}
    </div>
  );
}
