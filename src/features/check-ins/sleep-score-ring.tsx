import styles from "./daily-check-in.module.css";

type ScoreProps = { score?: number | null };

function validScore(score: ScoreProps["score"]) {
  return typeof score === "number" && Number.isFinite(score) && score >= 0 && score <= 100
    ? score
    : null;
}

export function MorningSleepScore({ score }: ScoreProps) {
  const value = validScore(score);
  return (
    <>
      <span className={styles.scoreCaption} aria-hidden="true">Sleep Score</span>
      <span className={styles.scoreDot} aria-hidden="true">·</span>
      <strong className={styles.inlineScore}>
        <span className="sr-only">{value === null ? "No sleep score recorded" : "Sleep score "}</span>
        {value === null ? <span aria-hidden="true">—</span> : `${value}%`}
      </strong>
    </>
  );
}

/** A measured zero has a value. A night without a report has only the track. */
export function SleepScoreRing({ score }: ScoreProps) {
  const value = validScore(score);
  const label = value === null ? "No sleep score recorded" : `Sleep score: ${value}%`;
  return (
    <span className={styles.scoreRing} role="img" aria-label={label} title={label}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle className={styles.scoreTrack} cx="20" cy="20" r="17" />
        {value !== null && value > 0 && (
          <circle className={styles.scoreArc} cx="20" cy="20" r="17" pathLength="100"
            strokeDasharray={`${value} 100`} transform="rotate(-90 20 20)" />
        )}
      </svg>
      <span className={styles.scoreValue} aria-hidden="true">
        {value ?? "—"}{value !== null && <small>%</small>}
      </span>
    </span>
  );
}
