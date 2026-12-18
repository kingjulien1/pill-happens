"use client";

import type { ReactNode } from "react";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { Input } from "@/components/ui/input";
import { CheckInRating, CheckInRatingsSection } from "../check-in-rating";
import { Label } from "@/components/ui/label";
import {
  withSleepStageTotals,
  sleepStageKeys,
  type MorningSleepDraft,
} from "./lib/morning-sleep";
import styles from "./morning-sleep-fields.module.css";

export const sleepRatings = [
  {
    key: "dreamRecall",
    label: "Dream recall",
    low: "None recalled",
    high: "Many dreams",
  },
  {
    key: "sleepiness",
    label: "Sleepiness now",
    low: "Wide awake",
    high: "Very sleepy",
  },
  { key: "sleepDepth", label: "Sleep depth", low: "Light", high: "Deep" },
  {
    key: "restfulness",
    label: "Restfulness",
    low: "Not restful",
    high: "Very restful",
  },
  {
    key: "sleepQuality",
    label: "Overall sleep quality",
    low: "Very poor",
    high: "Excellent",
  },
] as const;

type MinuteField =
  | "fallAsleepMinutes"
  | "awakeMinutes"
  | "lightMinutes"
  | "dreamMinutes"
  | "deepMinutes";

function DurationField({
  id,
  label,
  hours,
  minutes,
  disabled,
  readOnly,
  onHoursChange,
  onMinutesChange,
}: {
  id: string;
  label: string;
  hours: string;
  minutes: string;
  disabled: boolean;
  readOnly?: boolean;
  onHoursChange?: (next: string) => void;
  onMinutesChange?: (next: string) => void;
}) {
  return (
    <fieldset className={styles.durationField} disabled={disabled}>
      <legend className={styles.durationLegend}>{label}</legend>
      <div className={styles.durationInputs}>
        {(
          [
            ["hours", hours, "h", 24, onHoursChange],
            ["minutes", minutes, "min", 59, onMinutesChange],
          ] as const
        ).map(([unit, value, suffix, max, change]) => (
          <div className={styles.field} key={unit}>
            <Label htmlFor={`${id}-${unit}`}>
              {label}, {unit}
            </Label>
            <div className={styles.inputWithUnit}>
              <Input
                id={`${id}-${unit}`}
                name={`${id}-${unit}`}
                className={`${styles.input} ${styles.unitInput}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={max}
                step={1}
                value={value}
                placeholder={readOnly ? "—" : "0"}
                readOnly={readOnly}
                disabled={disabled}
                onChange={(event) => {
                  const next = event.target.value;
                  if (/^\d*$/.test(next) && Number(next) <= max) change?.(next);
                }}
              />
              <span className={styles.inputUnit} aria-hidden="true">
                {suffix}
              </span>
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function MinuteDuration({
  id,
  label,
  value,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const valid = !value || (/^\d+$/.test(value) && Number(value) <= 1440);
  const total = valid ? Number(value || 0) : 0;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return (
    <div>
      <DurationField
        id={id}
        label={label}
        hours={value && String(hours)}
        minutes={value && String(minutes)}
        disabled={disabled}
        onHoursChange={(next) =>
          onChange(
            next === "" && minutes === 0
              ? ""
              : String(Number(next) * 60 + minutes),
          )
        }
        onMinutesChange={(next) =>
          onChange(
            next === "" && hours === 0 ? "" : String(hours * 60 + Number(next)),
          )
        }
      />
      {!valid && (
        <p className={styles.hint}>
          Please re-enter this duration to finish the saved draft.
        </p>
      )}
    </div>
  );
}

export function SleepReadingSections({
  value,
  onChange,
  disabled,
  id,
  reportTools,
}: {
  value: MorningSleepDraft;
  onChange: (next: MorningSleepDraft) => void;
  disabled: boolean;
  id: string;
  reportTools?: ReactNode;
}) {
  const setField = <K extends keyof MorningSleepDraft>(
    key: K,
    next: MorningSleepDraft[K],
  ) => {
    const updated = { ...value, [key]: next };
    if ((key === "fellAsleep" || key === "outOfBed") && next === "") delete updated[key];
    if (
      sleepStageKeys.some((stage) => stage === key) &&
      !sleepStageKeys.some((stage) => updated[stage]?.trim())
    ) {
      updated.sleepHours =
        updated.sleepMinutes =
        updated.extraSleepHours =
        updated.extraSleepMinutes =
          "";
    }
    onChange(withSleepStageTotals(updated));
  };
  const duration = (key: MinuteField, label: string, suffix = "") => (
    <MinuteDuration
      key={key}
      id={`${id}-${key}${suffix}`}
      label={label}
      value={value[key] ?? ""}
      disabled={disabled}
      onChange={(next) => setField(key, next)}
    />
  );

  return (
    <>
      {reportTools}
      <DialogSubsection
        caption="Where the Night Went"
        detail="Hours & minutes"
        description={
          reportTools
            ? "Import a Sleep Cycle image or fill in the hours and minutes below. Light, Dream and Deep add up to time asleep. Leave missing stages blank and enter 0 for a recorded zero."
            : "Check the stage durations against your report. Light, Dream and Deep add up to time asleep. Leave missing stages blank and enter 0 for a recorded zero."
        }
        headingId={`${id}-duration-heading`}
      >
        <section
          className={styles.section}
          aria-labelledby={`${id}-duration-heading`}
          data-check-in-section="morning-duration"
        >
          <div className={styles.durations}>
            {duration("fallAsleepMinutes", "Asleep After", "-rest")}
            {duration("lightMinutes", "Light Sleep")}
            {duration("dreamMinutes", "Dream Sleep · REM")}
            {duration("deepMinutes", "Deep Sleep")}
            <DurationField
              id={`${id}-total-sleep`}
              label="Total recorded sleep"
              hours={value.sleepHours}
              minutes={value.sleepMinutes}
              disabled={disabled}
              readOnly
            />
            <DurationField
              id={`${id}-extra-sleep`}
              label="More Sleep You Wanted"
              hours={value.extraSleepHours}
              minutes={value.extraSleepMinutes}
              disabled={disabled}
              readOnly
            />
          </div>
          <p className={styles.hint}>
            More Sleep You Wanted is the gap between your stage total and your
            10 h 30 min target. It stops at zero if you’ve already reached it.
          </p>
        </section>
      </DialogSubsection>
      <DialogSubsection
        caption="Bed to Daylight"
        context="Tracker readings"
        detail="Local · 24h"
        description="Enter when sleep began and when you woke. If you leave Fell Asleep blank, your card uses Went to Bed plus Asleep After."
        headingId={`${id}-timeline-heading`}
      >
        <section
          className={styles.section}
          aria-labelledby={`${id}-timeline-heading`}
        >
          <div
            className={styles.schedule}
            data-check-in-section="morning-schedule"
          >
            <div className={styles.pair}>
              {(
                [
                  ["lightsOut", "Went to Bed"],
                  ["fellAsleep", "Fell Asleep"],
                  ["gotUp", "Woke Up"],
                  ["outOfBed", "Got Out of Bed"],
                ] as const
              ).map(([key, label]) => (
                <div className={styles.field} key={key}>
                  <Label htmlFor={`${id}-${key}`}>{label}</Label>
                  <Input
                    id={`${id}-${key}`}
                    name={key}
                    data-sleep-field={key}
                    className={`${styles.input} ${styles.timeInput}`}
                    type="time"
                    step={60}
                    value={value[key] ?? ""}
                    disabled={disabled}
                    onChange={(event) => setField(key, event.target.value)}
                  />
                </div>
              ))}
            </div>
            <div className={styles.pair}>
              {(
                [
                  ["reportScore", "Sleep Score", "%", 100],
                  ["regularity", "Regularity", "%", 100],
                  ["snoringMinutes", "Snoring", "min", 1440],
                  ["coughingRate", "Coughing", "/h", undefined],
                ] as const
              ).map(([key, label, unit, max]) => (
                <div className={styles.field} key={key}>
                  <Label htmlFor={`${id}-${key}`}>{label}</Label>
                  <div className={styles.inputWithUnit}>
                    <Input
                      id={`${id}-${key}`}
                      type="number"
                      min={0}
                      max={max}
                      step={key === "coughingRate" ? "any" : 1}
                      className={`${styles.input} ${styles.unitInput}`}
                      aria-label={`${label} (${unit})`}
                      disabled={disabled}
                      value={value[key] ?? ""}
                      onChange={(e) => setField(key, e.target.value)}
                    />
                    <span className={styles.inputUnit} aria-hidden="true">
                      {unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {duration("awakeMinutes", "Awake")}
          </div>
        </section>
      </DialogSubsection>
      <CheckInRatingsSection
        period="morning"
        title="How the Night Felt"
        detail="Your own read"
        description="Rate what you remember and how rested you feel now. Follow each slider’s end labels: a higher sleepiness score means sleepier, not better rested."
        headingId={`${id}-ratings-heading`}
      >
        {sleepRatings.map((rating) => (
          <CheckInRating
            key={rating.key}
            id={`${id}-${rating.key}`}
            name={rating.key}
            label={rating.label}
            low={rating.low}
            high={rating.high}
            morning
            value={value[rating.key]}
            disabled={disabled}
            onChange={(next) => setField(rating.key, next)}
          />
        ))}
      </CheckInRatingsSection>
    </>
  );
}
