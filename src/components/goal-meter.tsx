import styles from "./day-goals.module.css";

export function GoalMeter({
  amount,
  limit,
}: {
  amount: number | null;
  limit: number;
}) {
  const scale = Math.max(limit, amount ?? 0);
  const target = scale ? (limit / scale) * 100 : 0;
  const fill = scale ? ((amount ?? 0) / scale) * 100 : 0;
  return (
    <div className={styles.track} aria-hidden="true">
      <div className={styles.fill} style={{ width: fill + "%" }}>
        {amount !== null && amount > limit && (
          <i style={{ insetInlineStart: target + "%" }} />
        )}
      </div>
      <i className={styles.notch} style={{ insetInlineStart: target + "%" }} />
    </div>
  );
}

