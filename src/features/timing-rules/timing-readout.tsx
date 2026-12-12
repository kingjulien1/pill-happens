"use client";

import { type ReactNode } from "react";
import { LockKeyholeOpen } from "lucide-react";
import { toLocalInput } from "@/lib/domain";
import { afterInstant, intervalText } from "./timing-rules";
import { useRuleClock } from "./use-rule-clock";
import { TimingSubjectGlyph } from "./timing-subject-glyph";
import { getMedicationColor } from "@/features/medications/lib/medication-appearance";
import type { LockPreview, TimingRule, TimingWindow } from "./timing-rules";
import {
  readoutHistory,
  lockContribution,
  type HistoryEntry,
} from "./calculation/readout-history";
import styles from "./timing-status.module.css";

function elapsedLabel(ms: number) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

/** Show the configured interval for one unit, independently of the current draft quantity. */
export function TimingReadoutHeader({
  rule,
  name,
  savedWindows,
  now,
  medicationIcon,
  medicationColor,
}: {
  rule?: TimingRule;
  name: string;
  savedWindows?: readonly TimingWindow[];
  now: number;
  medicationIcon?: string;
  medicationColor?: string;
}) {
  const clock = useRuleClock(savedWindows?.at(-1)?.clears ?? 0, now);
  const latest = savedWindows?.[afterInstant(savedWindows, clock) - 1];
  const remaining = Math.max(0, (latest?.clears ?? clock) - clock);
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
        {rule ? (
          <>
            Currently Lock -{" "}
            <strong>{elapsedLabel(Math.ceil(remaining / 1000) * 1000)}</strong>
          </>
        ) : (
          "No timing rule"
        )}
      </span>
    </h3>
  );
}

/** Common status for a saved intake, a draft, and the resulting projected lock. */
function LockStatus({
  now,
  clears,
  computation,
  added,
}: {
  now: number;
  clears: number;
  computation?: string;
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
        computation,
        remaining + " left",
        added !== undefined && "+" + elapsedLabel(added) + " added",
      ]
        .filter(Boolean)
        .join(" · ")}
    >
      <span className={styles.countdown}>{remaining} left</span>
      {computation && <span className={styles.computation}>{computation}</span>}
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

function entryStatus(
  at: number,
  clears: number,
  previous: number | undefined,
  quantity: number,
  rule: TimingRule,
  now: number,
) {
  const { carried, added } = lockContribution(at, clears, previous);
  const unit = intervalText(rule.minutes);
  const capped =
    carried + Math.round(quantity * rule.minutes * 60_000) >
    rule.minutes * 60_000;
  const computation =
    (carried ? elapsedLabel(carried) + " + " : "") +
    quantity +
    " × " +
    unit +
    (capped ? " (cap " + unit + ")" : "");
  return (
    <LockStatus
      now={now}
      clears={clears}
      computation={computation}
      added={added}
    />
  );
}

export function TimingReadout({
  history,
  historyRule,
  quantity,
  projection,
  now,
  zone,
}: {
  history: readonly HistoryEntry[];
  quantity: number;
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
  const day = toLocalInput(new Date(displayNow), zone).slice(0, 10);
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
            {tone === "total" ? (
              "now"
            ) : (
              <>
                {at > displayNow && "in "}
                <Duration ms={Math.abs(displayNow - at)} />
                {at <= displayNow && <span className="sr-only"> ago</span>}
              </>
            )}
          </span>
        </span>
        <span className={styles.ruleLine} aria-hidden="true" />
        <span className={styles.result}>{result}</span>
      </div>
    );
  }
  return (
    <div className={styles.readout} data-timing-readout>
      {rows.map(({ entry, at, clears, previousDeadline }) =>
        row(
          "saved-" + entry.id,
          "prior",
          at,
          "Saved log · " + entry.medicationName,
          clears !== undefined && historyRule
            ? entryStatus(
                at,
                clears,
                previousDeadline,
                entry.quantity,
                historyRule,
                displayNow,
              )
            : null,
        ),
      )}
      {projection && (
        <>
          {row(
            "draft",
            "draft",
            projection.at,
            "Draft log",
            entryStatus(
              projection.at,
              projection.clears,
              projection.prior?.clears,
              quantity,
              projection.rule,
              displayNow,
            ),
          )}
          {row(
            "total",
            "total",
            displayNow,
            "Updated lock",
            <LockStatus
              now={displayNow}
              clears={projection.clears}
              computation={
                "until " +
                toLocalInput(new Date(projection.clears), zone).slice(11)
              }
            />,
          )}
        </>
      )}
    </div>
  );
}
