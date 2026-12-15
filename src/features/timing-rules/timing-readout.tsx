"use client";

import { CircleDashed, LockKeyholeOpen } from "lucide-react";
import { compactText } from "@/lib/compact-text";
import { toLocalInput } from "@/lib/domain";
import { TimingStatusLine } from "./timing-status-line";
import { useRuleClock } from "./use-rule-clock";
import {
  afterInstant,
  type LockPreview,
  type TimingRule,
  type TimingWindow,
} from "./timing-rules";
import { activeSelectionLock } from "./calculation/selection-locks";
import {
  clearedHistory,
  lockContribution,
} from "./calculation/readout-history";
import { elapsedLabel } from "./current-lock";
import styles from "./timing-status.module.css";

function ClockTime({
  at,
  zone,
  showDay = false,
}: {
  at: number;
  zone: string;
  showDay?: boolean;
}) {
  const local = toLocalInput(new Date(at), zone);
  return (
    <time dateTime={new Date(at).toISOString()} title={local.replace("T", " ")}>
      {showDay && local.slice(5, 10) + " · "}
      {local.slice(-5)}
    </time>
  );
}

function fixedDuration(ms: number) {
  return elapsedLabel(Math.max(1000, Math.round(ms / 1000) * 1000)).replace(
    / 0[ms]$/,
    "",
  );
}

function EquationTerm({ ms, label }: { ms: number; label: string }) {
  return (
    <div className={styles.term}>
      <strong>
        {ms > 0 ? (
          fixedDuration(ms)
        ) : (
          <>
            <CircleDashed aria-hidden="true" />
            <span className="sr-only">None</span>
          </>
        )}
      </strong>
      <small>{label}</small>
    </div>
  );
}

/** The equation uses the draft timestamp. Only the balance below the divider ticks. */
function DraftEquation({
  projection,
  clock,
  zone,
  name,
}: {
  projection: LockPreview;
  clock: number;
  zone: string;
  name: string;
}) {
  const { at, clears, prior, rule } = projection;
  const { carried, added } = lockContribution(at, clears, prior?.clears);
  const duration = clears - at;
  const future = clock < at;
  const active = clock < clears;
  const rollover =
    toLocalInput(new Date(clock), zone).slice(0, 10) !==
    toLocalInput(new Date(clears), zone).slice(0, 10);
  return (
    <section
      className={styles.equation}
      data-tone="draft"
      aria-label="Projected timing lock"
    >
      <div className={styles.previewTitle}>
        <b>Draft lock</b>
        <span>
          At <ClockTime at={at} zone={zone} />
        </span>
      </div>
      <div className={styles.terms}>
        <EquationTerm ms={carried} label="Carried" />
        <span className={styles.operator}>+</span>
        <EquationTerm ms={added} label="Draft adds" />
        <span className={styles.operator}>=</span>
        <EquationTerm
          ms={duration}
          label={
            duration >= rule.minutes * 60_000 ? "Total at cap" : "Total lock"
          }
        />
      </div>
      {carried > 0 && duration >= rule.minutes * 60_000 && (
        <p className={styles.capNote}>
          {added > 0
            ? "Only the time that fits under the cap is added."
            : "The carried time already fills the cap."}
        </p>
      )}
      <TimingStatusLine active={active} compact>
        <span title={name}>{name}</span>
        <span aria-hidden="true">−</span>
        <span>
          {active
            ? future
              ? fixedDuration(duration) + " at start"
              : elapsedLabel(Math.ceil((clears - clock) / 1000) * 1000) +
                " left now"
            : "Unlocked"}
        </span>
        <span>
          · {active ? "Clears" : "Cleared"}{" "}
          <ClockTime at={clears} zone={zone} showDay={rollover} />
        </span>
      </TimingStatusLine>
    </section>
  );
}

export function TimingReadout({
  history,
  historyRule,
  matching,
  name,
  projection,
  now,
  zone,
}: {
  history: readonly TimingWindow[];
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
  const subject = compactText(name);
  return (
    <div className={styles.readout} data-timing-readout>
      <p className={styles.ruleNote}>
        <span>{subject}</span> locks for up to{" "}
        <strong>{fixedDuration(historyRule.minutes * 60_000)}</strong> per
        entry.
      </p>
      {active ? (
        <p className={styles.source}>
          Latest matching log <ClockTime at={latest.at} zone={zone} />
          {historyRule.scope !== "medication" && (
            <> · {compactText(latest.entry.medicationName)}</>
          )}
          . Time still locked at the draft time carries forward.
        </p>
      ) : recent.length ? (
        <div className={styles.history}>
          <h4>Recently cleared</h4>
          {recent.map(({ entry, at, clears }) => (
            <div className={styles.historyRow} key={entry.id}>
              <span>
                <ClockTime
                  at={at}
                  zone={zone}
                  showDay={
                    toLocalInput(new Date(at), zone).slice(0, 10) !==
                    toLocalInput(new Date(clock), zone).slice(0, 10)
                  }
                />{" "}
                · {compactText(entry.medicationName)}
              </span>
              <span>
                <LockKeyholeOpen aria-hidden="true" /> Cleared{" "}
                <ClockTime at={clears} zone={zone} />
              </span>
            </div>
          ))}
        </div>
      ) : !latest ? (
        <p className={styles.source}>No earlier logs for this rule.</p>
      ) : null}
      {projection ? (
        <DraftEquation
          projection={projection}
          clock={clock}
          zone={zone}
          name={subject}
        />
      ) : (
        <p className={styles.source}>
          Set an amount and time to preview the lock.
        </p>
      )}
    </div>
  );
}
