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
  const draft =
    projection &&
    lockContribution(
      projection.at,
      projection.clears,
      projection.prior?.clears,
    );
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
      {projection && draft && (
        <div className={styles.timelineRow} data-tone="draft">
          <span className={styles.timePair}>
            <ClockTime at={projection.at} zone={zone} />
            <small>Draft</small>
          </span>
          <span
            className={styles.draftMath}
            title="Time carried over at the selected time, plus time added by this draft"
          >
            <Duration ms={draft.carried} /> +<Duration ms={draft.added} />
          </span>
          <span
            className={styles.finalPair}
            title="Projected time remaining / clearance time"
          >
            <Duration ms={projection.clears - clock} /> /{" "}
            <ClockTime at={projection.clears} zone={zone} />
          </span>
        </div>
      )}
    </div>
  );
}
