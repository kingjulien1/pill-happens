import styles from "./daily-check-in.module.css";

/** Morning uses the intake card’s shared time column and title alignment in both rows. */
export function MorningCardReadings({
  id, clock, dateTime, clockLabel, bedtime, score, duration, estimated, durationLabel, secondary,
}: {
  id: string;
  clock: string;
  dateTime: string;
  clockLabel: string;
  bedtime?: string | null;
  score?: number | null;
  duration: number | null;
  estimated: boolean;
  durationLabel: string;
  secondary: string;
}) {
  const hasScore = typeof score === "number" && Number.isFinite(score) && score >= 0 && score <= 100;
  return (
    <span id={id} className="intake-card-details medication-card-details">
      <span className="intake-card-heading medication-card-heading">
        <time className="intake-card-time" dateTime={dateTime} title={clockLabel} aria-label={clockLabel}>{clock}</time>
        <strong className="intake-card-name" data-check-in-title>Morning Check-In</strong>
        <span className={styles.morningScore} aria-label={hasScore ? `Sleep score: ${score}%` : "No sleep score recorded"}>
          <span className={styles.scoreCaption}>Sleep Score · </span>
          <strong>{hasScore ? `${score}%` : "—"}</strong>
        </span>
      </span>
      <span className="intake-card-heading medication-card-heading" data-has-indicators="false">
        <span className="intake-card-time" title="Lights out">
          <span className="sr-only">Lights out </span>
          {bedtime ? <time dateTime={bedtime}>{bedtime}</time> : "—"}
        </span>
        <span className={styles.morningDuration} data-estimated={estimated || undefined} title={`${durationLabel} · ${secondary}`}>
          {duration === null ? secondary : (
            <>
              {estimated ? "avg sleep" : "slept for"}{" "}
              <span className="intake-card-time">{Math.floor(duration / 60)}h {duration % 60}m</span>
            </>
          )}
        </span>
      </span>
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
