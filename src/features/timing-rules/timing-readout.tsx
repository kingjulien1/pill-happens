"use client";

import { type ReactNode } from "react";
import { LockKeyholeOpen } from "lucide-react";
import { toLocalInput, type Intake } from "@/lib/domain";
import { intervalText } from "./timing-rules";
import { useRuleClock } from "./use-rule-clock";
import { TimingSubjectGlyph } from "./timing-subject-glyph";
import { getMedicationColor } from "@/features/medications/lib/medication-appearance";
import type { LockPreview, TimingRule } from "./timing-rules";
import styles from "./timing-status.module.css";

function durationLabel(ms: number) {
  if (ms > 0 && ms < 60_000) return "<1m";
  return intervalText(Math.floor(Math.max(0, ms) / 60_000));
}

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
  medicationIcon,
  medicationColor,
}: {
  rule?: TimingRule;
  name: string;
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
      <span className={styles.headerNote}>
        <span aria-hidden="true">·</span> {rule ? "Per unit" : "Timing"}
      </span>
      <span className={styles.headerInterval}>
        {rule ? intervalText(rule.minutes) : "No timing rule"}
      </span>
    </h3>
  );
}

export function TimingReadout({
  entry,
  priorIntervalMinutes,
  subject,
  projection,
  proposed,
  now,
  zone,
}: {
  entry?: Intake;
  priorIntervalMinutes?: number;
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
  // Only the first hour after expiry displays seconds. Wake at expiry as well.
  const expiryHourEnd = (priorDeadline ?? 0) + 3_600_000;
  const nearExpiry =
    priorDeadline !== undefined &&
    now >= priorDeadline - 60_000 &&
    now < expiryHourEnd;
  const displayNow = useRuleClock(
    nearExpiry ? expiryHourEnd : (priorDeadline ?? 0),
    now,
    nearExpiry ? 1000 : 60_000,
  );
  if (!entry && !projection) return null;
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
    const isCurrent = tone === "total";
    const elapsed = Math.abs(displayNow - at);
    const duration =
      tone === "draft" ? elapsedLabel(elapsed) : durationLabel(elapsed);
    return (
      <div className={styles.timelineRow} data-tone={tone}>
        <span className={styles.timePair}>
          <b className={styles.startTime}>{time(at)}</b>
          <span
            className={styles.elapsed}
            title={
              isCurrent
                ? "Current time"
                : at > displayNow
                  ? "Time until this entry"
                  : "Time since this entry"
            }
          >
            <span aria-hidden="true">/ </span>
            {isCurrent ? (
              "now"
            ) : (
              <>
                {at > displayNow && "in "}
                {duration
                  .split(/(\d+)/)
                  .map((part, index) =>
                    index % 2 ? <b key={index}>{part}</b> : part,
                  )}
                {at <= displayNow && <span className="sr-only"> ago</span>}
              </>
            )}
          </span>
        </span>
        <span className={styles.ruleLine} aria-hidden="true" />
        <span className={styles.rowLabel} title={label + " - " + name}>
          {label} - <b className={styles.priorMedication}>{name}</b>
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
      <span className={styles.expired}>
        <LockKeyholeOpen aria-hidden="true" /> Expired Since{" "}
        {elapsedLabel(displayNow - priorDeadline)}
      </span>
    );
  return (
    <div className={styles.readout} data-timing-readout>
      {entry &&
        row("prior", priorAt, "Prior Log", entry.medicationName, priorStatus)}
      {projection && (
        <>
          {row(
            "draft",
            proposed,
            "Draft Log",
            subject,
            <b>+{durationLabel(total - carried)}</b>,
          )}
          {row(
            "total",
            displayNow,
            "Updated Lock",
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
