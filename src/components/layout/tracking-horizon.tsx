import styles from "./tracking-horizon.module.css";

// A few broad lunar plains and uneven impact basins stay legible on a phone.
// The lower-right lip of each crater catches the same upper-left light as the disc.
const lunarCraters = [
  [22, 38, 6, 8, -24], [33, 23, 3.4, 3, 10], [64, 21, 7, 5, 23],
  [81, 39, 3.8, 5, 10], [54, 46, 3, 2.8, 0], [30, 60, 4.2, 4, -10],
  [43, 74, 6, 5.2, -15], [72, 66, 4.8, 4.2, -22], [75, 74, 1.8, 2, 12],
  [58, 84, 2.1, 1.6, 15], [14, 53, 2, 3.8, -12],
];

function LunarSurface() {
  return (
    <svg viewBox="0 0 100 100" focusable="false" aria-hidden="true">
      <g fill="#716e8d" opacity=".27">
        <path d="M12 37c1-8 9-11 13-13 6-4 9-1 12 1 4 3 6-1 10 2 6 5 1 10-2 12-4 4-2 12-8 14-7 2-11-3-15-2-7 1-13-5-10-14Z"/>
        <path d="M52 22c2-7 12-10 18-7 5 2 3 7 9 10 6 4 4 12-1 15-3 2-2 7-6 10-6 4-12 0-13-5-1-4-10-4-11-10-1-4 6-7 4-13Z"/>
        <path d="M59 55c3-4 6-5 10-4 5 1 5 7 9 8 4 2 4 6 2 8-7 6-9 5-15 2-3-2-9-3-6-14Z"/>
      </g>
      <path d="M43 74 28 83m15-9 4 14m-4-14-10-9m10 9 16-6m-16 6-3-15"
        fill="none" stroke="#fff9ee" strokeWidth="1.1" opacity=".4"/>
      {lunarCraters.map(([x, y, rx, ry, tilt]) => (
        <g key={x + ":" + y} transform={`translate(${x} ${y}) rotate(${tilt})`}>
          <ellipse rx={rx} ry={ry} fill="#79758f" opacity=".38" />
          <path d={`M${-rx} 0 A${rx} ${ry} 0 0 0 ${rx} 0`}
            fill="none" stroke="#fff8e9" strokeWidth="1.5" opacity=".76"/>
        </g>
      ))}
    </svg>
  );
}

/** Notification history and Today share the same daybreak paint and sun crop. */
export function TrackingHorizon({ night = false }: { night?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={styles.sky}
      data-sky={night ? "night" : "day"}
    >
      <i className={styles.orb}>{night && <LunarSurface />}</i>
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
    <div aria-hidden="true" data-today-horizons="" data-drawn="" className={styles.edges}>
      <div className={styles.top}>
        <TrackingHorizon />
      </div>
      <div className={styles.bottom}>
        <TrackingHorizon night />
      </div>
    </div>
  );
}
