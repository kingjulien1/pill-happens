import { BedDouble } from "lucide-react";
import type { DayClockAverages } from "@/features/today/lib/day-clock-averages";
import { validClock } from "@/features/today/lib/day-clock-averages";
import {
  getMorningSleepSummary,
  overnightMinutes,
  recordedSleepOnset,
  type MorningSleep,
} from "./sleep/lib/morning-sleep";
import styles from "./daily-check-in.module.css";

/** Both clock cells use saved readings first and independently fall back to their daily average. */
function SleepClock({
  label,
  saved,
  average,
}: {
  label: string;
  saved: string | null;
  average?: string | null;
}) {
  const clock = saved ?? average;
  const caption = clock
    ? `${label}: ${clock}${saved ? "" : " (four-week average)"}`
    : `${label}: no recorded times yet`;
  return (
    <span
      className={styles.sleepClock}
      data-estimated={!saved || undefined}
      title={caption}
    >
      <span className="sr-only">
        {label}
        {!saved && clock ? " (four-week average)" : ""}{" "}
      </span>
      {clock ? <time dateTime={clock}>{clock}</time> : "—"}
    </span>
  );
}

function Percentage({
  label,
  value,
}: {
  label: string;
  value?: number | null;
}) {
  const available =
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100;
  return (
    <span className={styles.morningPercentage}>
      <span className={styles.scoreCaption}>{label}</span>
      <strong>
        {available ? (
          <>
            {Math.round(value)}
            <small>%</small>
          </>
        ) : (
          "—"
        )}
      </strong>
    </span>
  );
}

export function MorningCardReadings({
  sleep,
  averages,
  id,
}: {
  sleep?: MorningSleep | null;
  averages?: DayClockAverages;
  id: string;
}) {
  const wake = validClock(sleep?.gotUp) ? sleep.gotUp : null;
  const onset = recordedSleepOnset(sleep);
  const duration = overnightMinutes(
    onset ?? averages?.fellAsleep,
    wake ?? averages?.wakeUp,
  );
  return (
    <span id={id} className={styles.morningReadings}>
      <SleepClock label="Woke up" saved={wake} average={averages?.wakeUp} />
      <strong className={styles.morningTitle} data-check-in-title>
        Morning Check-In
      </strong>
      <Percentage label="Sleep" value={sleep?.reportScore} />
      <SleepClock
        label="Fell asleep"
        saved={onset}
        average={averages?.fellAsleep}
      />
      <span
        className={styles.sleptFor}
        title={
          duration === null
            ? "Add sleep onset and wake-up times"
            : "Time from sleep onset to waking, including any awakenings"
        }
      >
        <BedDouble aria-hidden="true" />
        {duration === null ? (
          "—"
        ) : (
          <span>
            {(!onset || !wake) && (
              <abbr title="Estimated from four-week averages">≈ </abbr>
            )}
            slept for {Math.floor(duration / 60)}h{duration % 60}m
          </span>
        )}
      </span>
      <Percentage
        label="Efficiency"
        value={getMorningSleepSummary(sleep).sleepEfficiency}
      />
    </span>
  );
}

/** Lucide alarm-clock outline with separate hands pivoting on the same pin. */
export function MorningAlarm() {
  return (
    <svg
      className={styles.alarm}
      viewBox="-3 -3 30 30"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g className={styles.alarmBody}>
        <circle cx="12" cy="13" r="8" />
        <path d="M5 3 2 6m20 0-3-3M6.38 18.7 4 21m13.64-2.33L20 21" />
        <path className={styles.minuteHand} d="M12 13V8.6" />
        <path className={styles.hourHand} d="m12 13 2.4 1.8" />
      </g>
      <path
        className={styles.soundWaves}
        d="M-.9 2.8 1.8.1m20.4 0 2.7 2.7"
        strokeWidth="1.25"
      />
    </svg>
  );
}
