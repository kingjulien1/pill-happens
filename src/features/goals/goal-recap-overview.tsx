import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Telescope } from "lucide-react";
import { StatisticBar } from "@/components/statistics/statistic-bar";
import { goalDaySummary, type DayGoalReading } from "./lib/goal-progress";
import styles from "./day-goals.module.css";

export function FittedGoalSummary({ children }: { children: ReactNode }) {
  const slot = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = slot.current;
    if (!box) return;
    const variants = Array.from(box.children);
    const fit = () => {
      const available = box.getBoundingClientRect().width;
      box.dataset.fit = String(
        variants.findIndex(
          (el) => el.getBoundingClientRect().width <= available,
        ),
      );
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    variants.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return (
    <span className={styles.overviewSummary} aria-hidden="true" ref={slot}>
      {children}
    </span>
  );
}

export function GoalRecapOverview({
  rows,
}: {
  rows: DayGoalReading[];
}) {
  const { assessed, within, above, unlogged } = goalDaySummary(rows);
  const total = rows.length;
  const noun = total === 1 ? "goal" : "goals";
  return (
    <section className={styles.overview} aria-label="Daily Overview">
      <header className={styles.overviewHead}>
        <h3>
          <Telescope aria-hidden="true" />
          Daily Overview
        </h3>
        <span className="sr-only">
          Entries logged for {assessed} of {total} {noun}.
        </span>
        <FittedGoalSummary>
          <span>
            Entries logged for <b>{assessed}</b> of <b>{total}</b> {noun}
          </span>
          <span>
            <b>{assessed}</b> of <b>{total}</b> logged
          </span>
          <span>
            <b>{assessed}</b>/<b>{total}</b> {noun}
          </span>
        </FittedGoalSummary>
      </header>
      <StatisticBar
        label="Share of this day’s goals by status"
        segments={[
          {
            label: "Within goal",
            value: within,
            tone: "blue",
            display: <b className={styles.number}>{within}</b>,
          },
          {
            label: "Above goal",
            value: above,
            tone: "fuchsia",
            display: <b className={styles.number}>{above}</b>,
          },
          {
            label: "Unlogged",
            value: unlogged,
            tone: "violet",
            display: <b className={styles.number}>{unlogged}</b>,
          },
        ]}
      />
    </section>
  );
}
