import { Blend } from "lucide-react";
import type { DayBoundaryTime } from "./lib/day-boundary-times";
import { validClock } from "./lib/day-clock-averages";
import styles from "./day-time-marker.module.css";

/** A saved clock supersedes the four-week estimate independently at each end of the day. */
export function DayTimeMarker({
  boundary,
  position,
  relatedClock,
  relatedLabel,
  sleepMinutes,
}: {
  boundary: DayBoundaryTime;
  position: "start" | "end";
  relatedClock?: string | null;
  relatedLabel: string;
  sleepMinutes: number | null;
}) {
  const morning = position === "start";
  const label = morning ? "Wakey Wakey" : "Nighty Night";
  const period = morning ? "Morning" : "Evening";
  const context =
    boundary.source === "saved"
      ? `From your saved ${period} Check-In.`
      : boundary.source === "average"
        ? "Average of recorded times in the previous four weeks."
        : `Default time. Add a time in ${period} Check-In.`;
  return (
    <div
      className={styles.marker}
      role="group"
      data-day-time-marker={position}
      data-time-source={boundary.source}
      title={context}
      aria-label={`${label}, ${boundary.time}. ${context}`}
    >
      <span className={styles.label}>{label}</span>
      {validClock(relatedClock) && (
        <span className={styles.before} title={relatedLabel}>
          <span className="sr-only">{relatedLabel} </span>{relatedClock}
          <span aria-hidden="true">·</span>
        </span>
      )}
      <span className={styles.clock}>
        <time className="intake-card-time" dateTime={boundary.time}>
          {boundary.time}
        </time>
        {boundary.source !== "saved" && (
          <Blend className={styles.blend} aria-hidden="true" />
        )}
      </span>
      {sleepMinutes !== null && (
        <span className={styles.after} title="Total sleep">
          <span aria-hidden="true">·</span>
          <span><span className="sr-only">Total sleep </span>{Math.floor(sleepMinutes / 60)}h{sleepMinutes % 60}m</span>
        </span>
      )}
    </div>
  );
}
