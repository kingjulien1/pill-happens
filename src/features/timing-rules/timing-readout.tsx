"use client";

import { type ReactNode } from "react";
import { MedicationGlyph } from "@/features/medications/medication-icon";
import { toLocalInput, type Intake } from "@/lib/domain";
import { intervalText } from "./timing-rules";
import { TimingSubjectGlyph } from "./timing-subject-glyph";
import type { LockPreview } from "./timing-rules";
import styles from "./timing-status.module.css";

function durationLabel(ms: number) {
  if (ms > 0 && ms < 60_000) return "<1m";
  return intervalText(Math.floor(Math.max(0, ms) / 60_000));
}

export function TimingReadout({
  entry,
  priorIcon,
  medicationName,
  medicationIcon,
  subject,
  projection,
  proposed,
  now,
  zone,
}: {
  entry?: Intake;
  priorIcon?: string;
  medicationName?: string;
  medicationIcon?: string;
  subject?: string;
  projection?: LockPreview;
  proposed: number;
  now: number;
  zone: string;
}) {
  const validTime = Number.isFinite(proposed) && proposed > 0;
  if (!entry && !(validTime && medicationName)) return null;
  const priorAt = entry ? Date.parse(entry.takenAt) : 0;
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
    glyph: ReactNode,
    name: string | undefined,
    value: ReactNode,
  ) {
    return (
      <div className={styles.timelineRow} data-tone={tone}>
        <b className={styles.startTime}>{time(at)}</b>
        <span className={styles.ruleLine} aria-hidden="true" />
        <span>
          {label}{" "}
          <b className={styles.priorMedication}>
            {glyph}
            {name}
          </b>
        </span>
        <span className={styles.result}>{value}</span>
      </div>
    );
  }
  const scopeGlyph = projection && (
    <TimingSubjectGlyph
      rule={projection.rule}
      medicationIcon={medicationIcon}
    />
  );
  return (
    <div className={styles.readout} data-timing-readout>
      {entry &&
        row(
          "prior",
          priorAt,
          "Prior Log Of",
          <MedicationGlyph icon={priorIcon} />,
          entry.medicationName,
          <>
            <b>{durationLabel(Math.abs(now - priorAt))}</b>{" "}
            {now >= priorAt ? "ago" : "from now"}
          </>,
        )}
      {validTime &&
        medicationName &&
        row(
          "upcoming",
          proposed,
          "About to Log",
          <MedicationGlyph icon={medicationIcon} />,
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
            scopeGlyph,
            subject,
            <b>+{durationLabel(total - carried)}</b>,
          )}
          {row(
            "total",
            now,
            "Sets new Lock for",
            scopeGlyph,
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
