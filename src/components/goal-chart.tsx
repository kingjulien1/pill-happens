"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { IntakeHistoryPlot } from "./intake-history-plot";
import Link from "next/link";
import {
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  CalendarRange,
} from "lucide-react";
import { formatDay, formatDose, shiftDayKey, type AppData } from "@/lib/domain";
import {
  type GoalChartDay,
  goalLabels,
  goalStatus,
  goalWindow,
  goalWindowStats,
  shortGoalDate,
} from "@/lib/goal-progress";
import { unitLabel, type GoalUnit } from "@/lib/goal-target";
import { CheckInSection, CheckInSectionHeader } from "./check-in-section";
import styles from "./goals-page.module.css";

function SelectedDay({
  day,
  unit,
  animate,
  onNavigate,
}: {
  day: GoalChartDay;
  unit: GoalUnit;
  animate: boolean;
  onNavigate?: () => void;
}) {
  const [phase, setPhase] = useState(animate ? "opening" : "ready");
  useEffect(() => {
    if (!animate) return;
    const enter = setTimeout(() => setPhase("revealing"), 1050);
    const finish = setTimeout(() => setPhase("ready"), 2150);
    return () => {
      clearTimeout(enter);
      clearTimeout(finish);
    };
  }, [animate]);
  const amount = (n: number | null) =>
    n === null ? "—" : formatDose(n) + " " + unitLabel(unit, n);
  const difference =
    day.limit !== null && day.total !== null ? day.total - day.limit : null;
  return (
    <section
      className={styles.selectedDay}
      data-phase={phase}
      aria-label="Selected day"
    >
      <header>
        <div>
          <small>Selected tracking day</small>
          <strong>
            <CalendarDays size={16} /> {shortGoalDate(day.day)}
          </strong>
        </div>
        <Link href={`/history/${day.day}`} onNavigate={onNavigate}>
          Day log <ArrowUpRight size={14} />
        </Link>
      </header>
      <div className={styles.dayReadout} aria-busy={phase === "opening"}>
        {phase === "opening" && (
          <span className={styles.dayLoading} role="status">
            Preparing day summary…
          </span>
        )}
        <div
          className={styles.dayValues}
          style={{ visibility: phase === "opening" ? "hidden" : undefined }}
        >
          <dl>
            {[
              ["Logged total", amount(day.total)],
              ["Daily maximum", amount(day.limit)],
              ["Log entries", day.count],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p>
            {day.total === null
              ? "No entries recorded for this day."
              : difference === null
                ? "No daily maximum was set for this day."
                : difference === 0
                  ? "The logged total matched the daily maximum."
                  : amount(Math.abs(difference)) +
                    (difference > 0 ? " above" : " below") +
                    " the daily maximum."}
          </p>
        </div>
      </div>
    </section>
  );
}

export function GoalChart({
  data,
  planKey,
  unit,
  today,
  end,
  first,
  onEndChange,
  onNavigate,
  plotId,
  dialog = false,
}: {
  data: AppData;
  planKey: string;
  unit: GoalUnit;
  today: string;
  end: string;
  first: string;
  onNavigate?: () => void;
  plotId?: string;
  dialog?: boolean;
  onEndChange: (day: string) => void;
}) {
  const [length, setLength] = useState(14);
  const [picked, setPicked] = useState(end);
  const [animatedDay, setAnimatedDay] = useState<string | null>(null);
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
    const date = next > today ? today : next;
    setAnimatedDay(null);
    onEndChange(date);
    setPicked(date);
  }
  const panel = (
    <section
      id={plotId}
      className={styles.chartPanel}
      data-dialog-chart={dialog || undefined}
      aria-labelledby={chartId}
      data-goal-chart
    >
      <header className={styles.chartHead}>
        {dialog ? (
          <strong className={styles.rangeLabel}><CalendarRange aria-hidden="true" /> Chart range</strong>
        ) : (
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
        )}
        <div className={styles.ranges} role="group" aria-label="Chart range">
          {[7, 14, 28].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={n + " days"}
              aria-pressed={length === n}
              onClick={() => {
                setAnimatedDay(null);
                setLength(n);
              }}
            >
              {dialog ? <><span>{n} days</span><small>{n / 7} {n === 7 ? "week" : "weeks"}</small></> : `${n}d`}
            </button>
          ))}
        </div>
      </header>
      <div className={styles.chartWindow}>
        <span>
          {dialog ? formatDay(days[0].day, { weekday: undefined, month: "long", year: undefined }) : shortGoalDate(days[0].day)} –{" "}
          {formatDay(end, {
            weekday: undefined,
            month: dialog ? "long" : "short",
            year: dialog ? undefined : "numeric",
          })}
        </span>
        <div>
          <button
            type="button"
            aria-label={dialog ? `Previous ${length} days` : "Previous chart period"}
            disabled={!priorEnd || days[0].day <= first}
            onClick={() => priorEnd && moveEnd(priorEnd)}
          >
            <ChevronLeft />
            {dialog && <span>{length} days</span>}
          </button>
          <button
            type="button"
            aria-label={dialog ? `Next ${length} days` : "Next chart period"}
            disabled={end >= today}
            onClick={() => moveEnd(shiftDayKey(end, length))}
          >
            {dialog && <span>{length} days</span>}
            <ChevronRight />
          </button>
        </div>
      </div>
      <IntakeHistoryPlot
        days={days}
        unit={unit}
        selected={selected}
        onSelect={(day) => {
          if (day !== selected.day) {
            setAnimatedDay(day);
            setPicked(day);
          }
        }}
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
      {dialog ? (
        <>
          <SelectedDay
            key={selected.day + (animatedDay === selected.day ? "-transition" : "")}
            day={selected}
            unit={unit}
            animate={animatedDay === selected.day}
            onNavigate={onNavigate}
          />
          <hr className={styles.detailRule} />
        </>
      ) : (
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
          <Link onNavigate={onNavigate} href={`/history/${selected.day}`}>
            Day log <ArrowUpRight size={13} />
          </Link>
        </div>
      )}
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
        <summary>
          Daily figures
          {dialog && (
            <small>
              {days.length} days · {unit}
            </small>
          )}
        </summary>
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
  return dialog ? (
    <div className={styles.checkpointSection}>
      <CheckInSection
        caption="Intake history"
        context="Daily totals"
        detail={length + "-day window"}
        headingId={chartId}
        description="Select a bar to see that day’s entries and compare the logged total with the goal in effect that day."
      >
        {panel}
      </CheckInSection>
    </div>
  ) : (
    panel
  );
}
