"use client";

import { compactText } from "@/lib/compact-text";
import { LockKeyholeOpen } from "lucide-react";
import { toLocalInput } from "@/lib/domain";
import { useRuleClock } from "./use-rule-clock";
import type { LockPreview, TimingRule, TimingWindow } from "./timing-rules";
import {
  readoutHistory,
  lockContribution,
} from "./calculation/readout-history";
import { elapsedLabel } from "./current-lock";
import styles from "./timing-status.module.css";

function ClockTime({ at, zone }: { at: number; zone: string }) {
  const local = toLocalInput(new Date(at), zone);
  return (
    <time dateTime={new Date(at).toISOString()} title={local.replace("T", " ")}>
      {local.slice(-5)}
    </time>
  );
}

/** The live rule status and expired entries share the same open-lock marker. */
function UnlockedStatus({ elapsed }: { elapsed?: number }) {
  return (
    <span className={styles.cleared}>
      <LockKeyholeOpen aria-hidden="true" />
      {elapsed === undefined ? "Unlocked" : (
        <span>
          <span className="sr-only">Lock expired </span>
          {elapsedLabel(Math.max(0, elapsed))} ago
        </span>
      )}
    </span>
  );
}

export function TimingReadoutHeader({
  rule,
  name,
  deadline,
  zone,
}: {
  rule: TimingRule;
  name: string;
  deadline?: number;
  zone: string;
}) {
  return (
    <h3 className={styles.readoutHeader} data-timing-heading>
      <span className={styles.headerName} title={name}>
        {compactText(name)}
      </span>
      <span className={styles.headerNote}>
        {elapsedLabel(rule.minutes * 60_000)} <small>/per 1 Entry</small>
      </span>
      {deadline === undefined ? (
        <UnlockedStatus />
      ) : (
        <span className={styles.headerInterval}>
          <b>Locked Until</b>{" "}<ClockTime at={deadline} zone={zone} />
        </span>
      )}
    </h3>
  );
}

/** All rows share a clock. Keep each changing duration in its own reserved column. */
function Duration({ ms }: { ms: number }) {
  return (
    <span className={styles.duration}>
      {elapsedLabel(Math.max(0, Math.ceil(ms / 1000) * 1000))}
    </span>
  );
}

/** The equation is evaluated at Time Taken. Its live readout has a separate
 * column so a backdated entry still adds up as the countdown ticks away. */
function DraftEquation({ projection, clock, zone }: {
  projection: LockPreview;
  clock: number;
  zone: string;
}) {
  const { at, clears, prior, rule } = projection;
  const { carried, added } = lockContribution(at, clears, prior?.clears);
  const duration = clears - at;
  const future = clock < at;
  const cleared = clock >= clears;
  const rollover = toLocalInput(new Date(at), zone).slice(0, 10) !==
    toLocalInput(new Date(clears), zone).slice(0, 10);
  return (
    <div className={styles.equation} data-tone="draft" role="group" aria-label="Projected timing lock">
      <div className={styles.term}>
        <strong><Duration ms={carried} /></strong>
        <small>Carried</small>
      </div>
      <span className={styles.operator}>+</span>
      <div className={styles.term}>
        <strong><Duration ms={added} /></strong>
        <small>Draft added</small>
      </div>
      <span className={styles.operator}>=</span>
      <div className={styles.term}>
        <strong><Duration ms={duration} /></strong>
        <small>{duration >= rule.minutes * 60_000 ? "At cap" : "Lock"} · <ClockTime at={at} zone={zone} /></small>
      </div>
      <div className={styles.outcome}>
        <strong><Duration ms={future ? duration : clears - clock} /> / <ClockTime at={clears} zone={zone} /></strong>
        <small>{future ? "At start" : cleared ? "Expired" : "Left now"} / {cleared ? "cleared" : "clears"}{rollover && <> · {toLocalInput(new Date(clears), zone).slice(5, 10)}</>}</small>
      </div>
    </div>
  );
}

export function TimingReadout({
  history,
  historyRule,
  projection,
  now,
  zone,
}: {
  history: readonly TimingWindow[];
  historyRule: TimingRule;
  projection?: LockPreview;
  now: number;
  zone: string;
}) {
  const until =
    Math.max(history.at(-1)?.clears ?? 0, projection?.clears ?? 0) + 3_600_000;
  const clock = useRuleClock(until, now);
  const rows = readoutHistory(history, clock).reverse();
  if (!rows.length && !projection) return null;
  return (
    <div className={styles.readout} data-timing-readout>
      {rows.length > 0 && (
        <div className={styles.listHeading}>
          <span>Saved logs</span>
          <span>Lock status</span>
        </div>
      )}
      {rows.map(({ at, entry, clears }) => (
        <div
          key={entry.id}
          className={styles.timelineRow}
          data-tone="prior"
          aria-label={"Saved log · " + entry.medicationName}
        >
          <span className={styles.timePair}>
            <ClockTime at={at} zone={zone} />
            <span className={styles.elapsed}>
              {" "}
              / <Duration ms={clock - at} />
            </span>
          </span>
          {historyRule.scope !== "medication" && (
            <span
              className={styles.savedMedication}
              title={entry.medicationName}
            >
              {compactText(entry.medicationName)}
            </span>
          )}
          {clears > clock ? (
            <span className={styles.result}>
              <ClockTime at={clears} zone={zone} /> /{" "}
              <Duration ms={clears - clock} />
            </span>
          ) : (
            <UnlockedStatus elapsed={clock - clears} />
          )}
        </div>
      ))}
      {projection && <DraftEquation projection={projection} clock={clock} zone={zone} />}
    </div>
  );
}
