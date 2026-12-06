import styles from "./day-goals.module.css";
import { StatisticBar } from "@/components/statistics/statistic-bar";

export function GoalMeter({
  amount,
  limit,
}: {
  amount: number | null;
  limit: number;
}) {
  const logged = amount ?? 0;
  return (
    <StatisticBar
      compact
      height="var(--goal-meter-height, 5px)"
      className={styles.meter}
      label={
        amount === null ? "No log yet" : `${amount} logged of ${limit} goal`
      }
      maximum={limit}
      marker={limit}
      segments={[
        { label: "Logged", value: Math.min(logged, limit), tone: "blue" },
        {
          label: "Above goal",
          value: Math.max(0, logged - limit),
          tone: "fuchsia",
        },
      ]}
    />
  );
}
