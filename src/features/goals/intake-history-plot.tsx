"use client";
import type { KeyboardEvent } from "react";
import { formatDose } from "@/lib/domain";
import {
  shortGoalDate,
  goalStatus,
  type GoalChartDay,
} from "./lib/goal-progress";
import { unitLabel, type GoalUnit } from "./lib/goal-target";
import styles from "./goals-page.module.css";

function targetPath(days: GoalChartDay[], ceiling: number) {
  let path = "";
  days.forEach(({ limit }, i) => {
    if (limit === null) return;
    const y = 100 - (100 * limit) / ceiling;
    path += i === 0 || days[i - 1].limit === null ? ` M ${i},${y}` : ` V ${y}`;
    path += ` H ${i + 1}`;
  });
  return path;
}

export function IntakeHistoryPlot({
  days,
  unit,
  selected,
  onSelect,
  showGoals = false,
}: {
  days: GoalChartDay[];
  unit: GoalUnit;
  selected: GoalChartDay;
  onSelect: (day: string) => void;
  showGoals?: boolean;
}) {
  const max = Math.max(
    ...days.map((d) => Math.max(d.total ?? 0, d.limit ?? 0)),
  );
  const ceiling = max || 1;
  const goalLine = showGoals ? targetPath(days, ceiling) : "";
  function arrowKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const destination = {
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      Home: 0,
      End: days.length - 1,
    }[e.key];
    if (destination === undefined) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(days.length - 1, destination));
    onSelect(days[next].day);
    e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
  }
  return (
    <div className={styles.plotWrap}>
      <div aria-hidden="true" className={styles.axis}>
        <span>{max > 0 ? formatDose(ceiling) : "—"}</span>
        <span>{unit}</span>
        <span>0</span>
      </div>
      <div className={styles.plot}>
        <div
          className={styles.bars}
          role="group"
          aria-label="Inspect a tracking day"
          style={{
            gridTemplateColumns: `repeat(${days.length},minmax(0,1fr))`,
          }}
        >
          {days.map((d, i) => (
            <button
              key={d.day}
              type="button"
              aria-pressed={selected.day === d.day}
              tabIndex={selected.day === d.day ? 0 : -1}
              aria-label={`${shortGoalDate(d.day)}, ${d.total === null ? "no intake logged" : formatDose(d.total) + " " + unitLabel(unit, d.total) + " logged"}${d.limit === null ? "" : ", daily goal " + formatDose(d.limit) + " " + unitLabel(unit, d.limit)}`}
              onKeyDown={(e) => arrowKey(e, i)}
              onClick={() => onSelect(d.day)}
              data-status={
                d.limit === null ? "none" : goalStatus(d.total, d.limit)
              }
            >
              <i
                data-empty={d.total === null || undefined}
                style={{
                  height:
                    d.total === null
                      ? undefined
                      : (100 * d.total) / ceiling + "%",
                }}
              />
            </button>
          ))}
        </div>
        {goalLine && (
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${days.length} 100`}
            preserveAspectRatio="none"
          >
            <path className={styles.goalBaseline} d={goalLine} vectorEffect="non-scaling-stroke" />
            <path className={styles.goalDashes} d={goalLine} vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
      <div className={styles.dayTicks} aria-hidden="true">
        {[
          days[0],
          days[Math.floor((days.length - 1) / 2)],
          days[days.length - 1],
        ]
          .filter((d, i, ticks) => ticks.indexOf(d) === i)
          .map((d) => (
            <span key={d.day}>{shortGoalDate(d.day)}</span>
          ))}
      </div>
    </div>
  );
}
