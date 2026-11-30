"use client";

import { useId, useMemo, useState } from "react";
import { IntakeHistoryPlot } from "./intake-history-plot";
import Link from "next/link";
import {
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatDay, formatDose, shiftDayKey, type AppData } from "@/lib/domain";
import {
  goalLabels,
  goalStatus,
  goalWindow,
  goalWindowStats,
  shortGoalDate,
} from "@/lib/goal-progress";
import { unitLabel, type GoalUnit } from "@/lib/goal-target";
import { CheckInSectionHeader } from "./check-in-section";
import styles from "./goals-page.module.css";

export function GoalChart({
  id,
  data,
  planKey,
  unit,
  today,
  latestDay = today,
  onNavigate,
  end,
  first,
  onEndChange,
}: {
  id?: string;
  data: AppData;
  planKey: string;
  unit: GoalUnit;
  today: string;
  latestDay?: string;
  onNavigate?: () => void;
  end: string;
  first: string;
  onEndChange: (day: string) => void;
}) {
  const [length, setLength] = useState(14);
  const [picked, setPicked] = useState(end);
  const chartId = useId();
  const days = useMemo(
    () => goalWindow(data, planKey, end, length),
    [data, planKey, end, length],
  );
  const priorEnd =
    days[0].day === "0000-01-01" ? null : shiftDayKey(days[0].day, -1);
  const previous = useMemo(
    () => (priorEnd ? goalWindow(data, planKey, priorEnd, length) : []),
    [data, planKey, priorEnd, length],
  );
  const stats = goalWindowStats(days, today),
    preceding = goalWindowStats(previous, today);
  const delta =
    stats.average !== null && preceding.average !== null
      ? stats.average - preceding.average
      : null;
  const selected = days.find((d) => d.day === picked) ?? days[days.length - 1];
  const noChartData = !days.some((d) => d.total !== null || d.limit !== null);
  function moveEnd(next: string) {
    const date = next > latestDay ? latestDay : next;
    onEndChange(date);
    setPicked(date);
  }
  return (
    <section
      id={id}
      className={styles.chartPanel}
      aria-labelledby={chartId}
      data-goal-chart
    >
      <header className={styles.chartHead}>
        <div className={styles.sectionHeading}>
          <CheckInSectionHeader
            caption={
              <>
                <ChartNoAxesColumn /> Intake history
              </>
            }
            headingId={chartId}
          />
        </div>
        <div className={styles.ranges} role="group" aria-label="Chart range">
          {[7, 14, 28].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={n + " days"}
              aria-pressed={length === n}
              onClick={() => setLength(n)}
            >
              {n}d
            </button>
          ))}
        </div>
      </header>
      <div className={styles.chartWindow}>
        <span>
          {shortGoalDate(days[0].day)} –{" "}
          {formatDay(end, {
            weekday: undefined,
            month: "short",
            year: "numeric",
          })}
        </span>
        <div>
          <button
            type="button"
            aria-label="Previous chart period"
            disabled={!priorEnd || days[0].day <= first}
            onClick={() => priorEnd && moveEnd(priorEnd)}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            aria-label="Next chart period"
            disabled={end >= latestDay}
            onClick={() => moveEnd(shiftDayKey(end, length))}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <IntakeHistoryPlot
        days={days}
        unit={unit}
        selected={selected}
        onSelect={setPicked}
        showGoals
      />
      <div className={styles.legend}>
        <span>
          <i />
          Logged {unit === "mg" ? "mg" : "intakes"}
        </span>
        <span>
          <i />
          Daily goal
        </span>
        <span>
          <i />
          No log
        </span>
      </div>
      <div className={styles.inspector} aria-live="polite">
        <div>
          <strong>
            {shortGoalDate(selected.day)}
            {selected.day === today ? " · Today" : ""}
          </strong>
          <span>
            {selected.total === null
              ? "No intake logged"
              : formatDose(selected.total) +
                " " +
                unitLabel(unit, selected.total) +
                " logged"}{" "}
            ·{" "}
            {selected.limit === null
              ? "No goal set"
              : `${formatDose(selected.limit)} ${unitLabel(unit, selected.limit)} goal`}
          </span>
        </div>
        <Link href={`/history/${selected.day}`} onNavigate={onNavigate}>
          Day log <ArrowUpRight size={13} />
        </Link>
      </div>
      {noChartData && (
        <p className={styles.tip}>
          There are no entries or goals for this period. Choose another date to
          explore your history.
        </p>
      )}
      <dl className={styles.stats}>
        <div>
          <dt>Days within goal</dt>
          <dd>
            {stats.assessed ? `${stats.within} / ${stats.assessed}` : "—"}
          </dd>
        </div>
        <div>
          <dt>Daily average</dt>
          <dd>
            {stats.average === null ? (
              "—"
            ) : (
              <>
                {formatDose(Number(stats.average.toFixed(2)))}{" "}
                <small>{unitLabel(unit, stats.average)}</small>
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Logged days</dt>
          <dd>{stats.recorded}</dd>
        </div>
      </dl>
      <p className={styles.tip}>
        Figures use finished days with logs.{" "}
        {delta === null
          ? "Days within goal include days exactly at your maximum."
          : `The average is ${Math.abs(delta) < 0.005 ? "unchanged" : formatDose(Number(Math.abs(delta).toFixed(2))) + " " + unitLabel(unit, Math.abs(delta)) + " " + (delta < 0 ? "lower" : "higher")} compared with ${preceding.recorded} logged ${preceding.recorded === 1 ? "day" : "days"} in the previous ${length}-day window.`}
      </p>
      <details className={styles.dataDetails}>
        <summary>Daily figures</summary>
        <table>
          <caption className="sr-only">
            Daily intake totals and goals in{" "}
            {unit === "mg" ? "milligrams" : "logged intakes"}
          </caption>
          <thead>
            <tr>
              <th>Day</th>
              <th>Logged</th>
              <th>Goal</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.day}>
                <th scope="row">{shortGoalDate(d.day)}</th>
                <td>{d.total === null ? "—" : formatDose(d.total)}</td>
                <td>{d.limit === null ? "—" : formatDose(d.limit)}</td>
                <td>
                  {d.limit === null
                    ? "No goal"
                    : goalLabels[goalStatus(d.total, d.limit)]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
