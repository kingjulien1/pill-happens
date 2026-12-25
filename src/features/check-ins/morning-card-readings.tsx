import styles from "./daily-check-in.module.css";

function Percentage({ label, value }: { label: string; value?: number | null }) {
  const available = typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
  return (
    <span className={styles.morningScore}>
      <small className={styles.readingLabel}>{label}</small>
      <strong>{available ? <>{Math.round(value)}<span className={styles.percentSign}>%</span></> : <span aria-label="Unavailable">—</span>}</strong>
    </span>
  );
}

export function TimeConnector({ morning = false }: { morning?: boolean }) {
  const dotWidth = morning ? 6.08 : 4.56;
  return (
      <svg className={styles.sleepConnector} viewBox="0 0 36 48" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <g stroke="currentColor" strokeWidth="2.03" strokeLinecap="round" strokeLinejoin="round">
          <path d={morning ? "M3 12 C12 12 13 36 23 36" : "M3 12 C14 12 19 36 31 36"} vectorEffect="non-scaling-stroke" />
          <path d="M3 36 H33 M29 32.5 33 36 29 39.5" vectorEffect="non-scaling-stroke" />
          <path d="M3 12h.01" strokeWidth={dotWidth} vectorEffect="non-scaling-stroke" />
          <path d="M3 36h.01" strokeWidth={dotWidth} vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
  );
}

export function MorningCardReadings({
  id, wake, bedtime, bedtimeLabel, score, efficiency, duration, estimated, durationLabel,
}: {
  id: string;
  wake: string;
  bedtime?: string | null;
  bedtimeLabel: string;
  score?: number | null;
  efficiency: number | null;
  duration: number | null;
  estimated: boolean;
  durationLabel: string;
}) {
  return (
    <span id={id} className={styles.morningReadings}>
      <time className={styles.morningClock} dateTime={wake} title="Wake up"><span className="sr-only">Wake up </span>{wake}</time>
      <TimeConnector morning />
      <span className={styles.morningRow}>
        <strong className={styles.morningTitle} data-check-in-title>Morning Check-In</strong>
        <Percentage label="Sleep" value={score} />
      </span>
      <span className={styles.morningClock} title={bedtimeLabel}><span className="sr-only">{bedtimeLabel} </span>{bedtime ? <time dateTime={bedtime}>{bedtime}</time> : "—"}</span>
      <span className={styles.morningRow}>
        <span className={styles.morningDuration} title={durationLabel}>
          <span className="sr-only">{durationLabel} </span>
          <span className={styles.morningClock}>{duration === null ? "—" : `${Math.floor(duration / 60)}h ${duration % 60}m`}</span>
          {duration !== null && <small className={styles.readingLabel}><span aria-hidden="true">· </span>{estimated ? "avg sleep" : "time slept"}</small>}
        </span>
        <Percentage label="Efficiency" value={efficiency} />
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
        <circle cx="12" cy="13" r="1.15" fill="currentColor" stroke="none" />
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
