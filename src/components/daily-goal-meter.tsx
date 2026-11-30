import { useMemo, type CSSProperties } from "react";
import { doseMg, type Intake } from "@/lib/domain";
import { goalMeterSegments, percentOfGoal } from "@/lib/goal-progress";
import type { GoalUnit } from "@/lib/goal-target";
import styles from "./day-goals.module.css";

/** The recap supplies newest-first records. Paint the cuts in logging order. */
export function DailyGoalMeter({
  entries,
  unit,
  limit,
  amount,
}: {
  entries: Intake[];
  unit: GoalUnit;
  limit: number;
  amount: number | null;
}) {
  const segments = useMemo(
    () =>
      goalMeterSegments(
        entries
          .map((entry) => (unit === "intakes" ? 1 : doseMg(entry)))
          .reverse(),
        limit,
      ),
    [entries, unit, limit],
  );
  const percentage = percentOfGoal(amount, limit);
  return (
    <div className={styles.meterRow}>
      <div
        className={styles.segmentedTrack}
        aria-hidden="true"
        style={{ "--segment-count": segments.length || 1 } as CSSProperties}
      >
        {segments.map(({ tone, value }, i) => (
          <i
            key={i}
            data-segment={tone}
            style={{ flexGrow: (100 * value) / Math.max(amount ?? 0, limit) }}
          />
        ))}
      </div>
      {percentage !== null && (
        <span className={styles.percent}>
          <b>{percentage}</b> of goal
        </span>
      )}
    </div>
  );
}
