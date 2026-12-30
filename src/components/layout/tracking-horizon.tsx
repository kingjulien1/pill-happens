import styles from "./tracking-horizon.module.css";

/** Notification history and Today share the same daybreak paint and sun crop. */
export function TrackingHorizon({ night = false }: { night?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={styles.sky}
      data-sky={night ? "night" : "day"}
    >
      <i className={styles.orb} />
      {night && (
        <span className={styles.stars}>
          {Array.from({ length: 7 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      )}
    </span>
  );
}

export function TodayHorizons() {
  return (
    <div aria-hidden="true" data-today-horizons="" className={styles.edges}>
      <div className={styles.top}>
        <TrackingHorizon />
      </div>
      <div className={styles.bottom}>
        <TrackingHorizon night />
      </div>
    </div>
  );
}
