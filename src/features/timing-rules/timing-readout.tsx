"use client";

import { type ReactNode } from "react";
import { LockKeyholeOpen } from "lucide-react";
import { toLocalInput, type Intake } from "@/lib/domain";
import { intervalText } from "./timing-rules";
import { useRuleClock } from "./use-rule-clock";
import type { LockPreview } from "./timing-rules";
import styles from "./timing-status.module.css";

function durationLabel(ms: number) {
  if (ms > 0 && ms < 60_000) return "<1m";
  return intervalText(Math.floor(Math.max(0, ms) / 60_000));
}

export function TimingReadout({
  entry,
  priorIntervalMinutes,
  medicationName,
  subject,
  projection,
  proposed,
  now,
  zone,
}: {
  entry?: Intake;
  priorIntervalMinutes?: number;
  medicationName?: string;
  subject?: string;
  projection?: LockPreview;
  proposed: number;
  now: number;
  zone: string;
}) {
  const validTime = Number.isFinite(proposed) && proposed > 0;
  const priorAt = entry ? Date.parse(entry.takenAt) : 0;
  // This row describes the configured minimum measured from the displayed log.
  // The draft projection and the Save button use the quantity-adjusted rule balance.
  const priorDeadline =
    entry && priorIntervalMinutes !== undefined
      ? priorAt + priorIntervalMinutes * 60_000
      : undefined;
  const displayNow = useRuleClock(priorDeadline ?? 0, now, 60_000);
  if (!entry && !(validTime && medicationName)) return null;
  const carried = projection
    ? Math.max(0, (projection.prior?.clears ?? proposed) - proposed)
    : 0;
  const total = projection ? projection.clears - proposed : 0;
  const day = toLocalInput(new Date(validTime ? proposed : now), zone).slice(
    0,
    10,
  );
  function time(at: number) {
    const date = new Date(at);
    const local = toLocalInput(date, zone);
    return (
      <time dateTime={date.toISOString()} title={local.replace("T", " ")}>
        {local.slice(11)}
        {local.slice(0, 10) !== day && <small>{local.slice(0, 10)}</small>}
      </time>
    );
  }
  function row(
    tone: string,
    at: number,
    label: string,
    name: string | undefined,
    value: ReactNode,
  ) {
    return (
      <div className={styles.timelineRow} data-tone={tone}>
        <span className={styles.timePair}>
          <b className={styles.startTime}>{time(at)}</b>
          <span
            className={styles.elapsed}
            title={
              at > displayNow
                ? "Time until this entry"
                : "Time since this entry"
            }
          >
            <span aria-hidden="true">/ </span>
            {at > displayNow ? "in " : ""}
            {durationLabel(Math.abs(displayNow - at))}
            <span className="sr-only">{at > displayNow ? "" : " ago"}</span>
          </span>
        </span>
        <span className={styles.ruleLine} aria-hidden="true" />
        <span>
          {label} <b className={styles.priorMedication}>{name}</b>
        </span>
        <span className={styles.result}>{value}</span>
      </div>
    );
  }
  const priorStatus =
    priorDeadline === undefined ? null : displayNow < priorDeadline ? (
      <span className={styles.lockDuration}>
        {durationLabel(priorDeadline - displayNow)} left
      </span>
    ) : (
      <span className={styles.expiry}>
        <span className={styles.expired}>
          <LockKeyholeOpen aria-hidden="true" /> Lock Expired
        </span>
        <span className={styles.lockDuration}>
          {durationLabel(displayNow - priorDeadline)} ago
        </span>
      </span>
    );
  return (
    <div className={styles.readout} data-timing-readout>
      {entry &&
        row(
          "prior",
          priorAt,
          "Prior Log Of",
          entry.medicationName,
          priorStatus,
        )}
      {validTime &&
        medicationName &&
        row(
          "upcoming",
          proposed,
          "About to Log",
          medicationName,
          projection &&
            (carried > 0 ? (
              <>
                <b>{durationLabel(carried)}</b> before lock clears
              </>
            ) : (
              "No prior lock"
            )),
        )}
      {projection && (
        <>
          {row(
            "draft",
            proposed,
            "Draft Log for",
            subject,
            <b>+{durationLabel(total - carried)}</b>,
          )}
          {row(
            "total",
            displayNow,
            "Sets new Lock for",
            subject,
            <>
              <b>{durationLabel(total)}</b>
              {total === projection.rule.minutes * 60_000 && " (cap)"}{" "}
              <span className={styles.deadline}>
                until {time(projection.clears)}
              </span>
            </>,
          )}
        </>
      )}
    </div>
  );
}
