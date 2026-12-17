import { Blend } from "lucide-react";
import type { DayBoundaryTime } from "./lib/day-boundary-times";
import styles from "./day-time-marker.module.css";

/** A saved clock supersedes the four-week estimate independently at each end of the day. */
export function DayTimeMarker({
  boundary,
  position,
}: {
  boundary: DayBoundaryTime;
  position: "start" | "end";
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
      <span className={styles.clock}>
        <time className="intake-card-time" dateTime={boundary.time}>
          {boundary.time}
        </time>
        {boundary.source !== "saved" && (
          <Blend className={styles.blend} aria-hidden="true" />
        )}
      </span>
    </div>
  );
}
