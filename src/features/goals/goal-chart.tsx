"use client";

import { StatisticMeter } from "@/components/statistics/statistic-bar";
import { useId, useMemo, useState, type ReactNode } from "react";
import { IntakeHistoryPlot } from "./intake-history-plot";
import { StatisticsLoading } from "@/components/statistics/statistics-loading";
import Link from "next/link";
import {
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { dayKey, dayIntakes, doseMg, formatDay, formatDose, shiftDayKey, type AppData, type Medication } from "@/lib/domain";
import { getMedicationCategories } from "@/features/medications/lib/medication-categories";
import { intakeDraftTimestamp, isIntakeFormDraft } from "@/features/intakes/lib/intake-form-draft";
import { MAX_INTAKE_QUANTITY } from "@/features/intakes/lib/intake-quantity";
import {
  type GoalChartDay,
  goalLabels,
  goalStatus,
  goalWindow,
  goalWindowStats,
  shortGoalDate,
  seriesSubject,
} from "./lib/goal-progress";
import { unitLabel, type GoalUnit } from "./lib/goal-target";
import { DialogSubsection, DialogSubsectionHeader } from "@/components/dialogs/dialog-subsection";
import styles from "./goals-page.module.css";

function ChartDayReveal({ animate, children }: { animate: boolean; children: ReactNode }) {
  const [phase, setPhase] = useState(animate ? "opening" : "ready");
  if (phase === "opening") {
    return (
      <div aria-busy="true">
        <StatisticsLoading
          label="Preparing your day…"
          readyLabel="Day ready"
          onComplete={() => setPhase("revealing")}
        />
      </div>
    );
  }
  return <div aria-busy="false" className={phase === "revealing" ? styles.dayReveal : undefined}>{children}</div>;
}

function SelectedDay({
  day,
  unit,
  animate,
  onNavigate,
  comparisons,
  draftAdjustment,
  entries,
}: {
  day: GoalChartDay;
  unit: GoalUnit;
  animate: boolean;
  onNavigate?: () => void;
  comparisons: { label: string; average: number | null; recorded: number; projected: number | null | undefined }[];
  draftAdjustment?: number | null;
  entries: { id: string; name: string; time: string; amount: string; route?: string; note: string }[];
}) {
  const amount = (n: number | null) =>
    n === null ? "—" : formatDose(n) + " " + unitLabel(unit, n);
  const difference =
    day.limit !== null && day.total !== null ? day.total - day.limit : null;
  const comparisonMax = Math.max(0, ...comparisons.map((item) => item.average ?? 0));
  return (
    <section
      className={styles.selectedDay}
      aria-label="Selected day"
    >
      <header>
        <div>
          <strong>
            {formatDay(day.day, { weekday: undefined, month: "long", year: undefined })}
          </strong>
          <span aria-hidden="true">·</span>
          <small>Selected tracking day</small>
        </div>
        <Link href={`/history/${day.day}`} onNavigate={onNavigate}>
          Day log <ArrowUpRight size={14} />
        </Link>
      </header>
      <div className={styles.dayReadout}>
        <ChartDayReveal animate={animate}>
          <div className={styles.dayValues}>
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
            {draftAdjustment !== undefined && (
              <p>With saved draft · {draftAdjustment === null ? "Amount incomplete" : amount((day.total ?? 0) + draftAdjustment)}</p>
            )}
            <strong className={styles.dayComparisonHeading}>Recent daily averages</strong>
            <div className={styles.dayComparisons}>
              {comparisons.map(({ label, average, recorded, projected }, index) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{average === null ? "—" : amount(Number(average.toFixed(2)))}</strong>
                  <StatisticMeter label={label} value={average} maximum={comparisonMax} height="4px" tone={index ? "fuchsia" : "blue"} />
                  <small>{recorded} logged {recorded === 1 ? "day" : "days"}</small>
                  {projected !== undefined && <small>With drafts · {projected === null ? "Incomplete" : amount(Number(projected.toFixed(2)))}</small>}
                </div>
              ))}
            </div>
            {entries.length > 0 && <div className={styles.dayEntries}><strong>Recorded entries</strong>{entries.map((entry) => <div key={entry.id}><span>{entry.time} · {entry.name}{entry.route && entry.route !== "unspecified" && <small> · {entry.route}</small>}{entry.note && <small className={styles.dayEntryNote}>{entry.note}</small>}</span><b>{entry.amount}</b></div>)}</div>}
            <p>These averages include recorded days through this tracking day. Open the day log to review or correct its entries.</p>
            <Link className={styles.dayAction} href={`/history/${day.day}`} onNavigate={onNavigate}>
              Review day log <ArrowUpRight size={14} />
            </Link>
          </div>
        </ChartDayReveal>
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
  draftSummary,
  intakeDrafts,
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
  draftSummary?: { count: number; adjustment: number | null; quantityAdjustment: number | null };
  intakeDrafts?: Record<string, { value: unknown }>;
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
  const subject = seriesSubject(planKey);
  const belongs = (med: Medication | undefined) => !!med && (subject === med.id || (subject.startsWith("class:") && getMedicationCategories(med).some((category) => `class:${category}` === subject)));
  const draftByDay = new Map<string, { adjustment: number; countAdjustment: number; incomplete: boolean }>();
  for (const [key, record] of Object.entries(intakeDrafts ?? {})) {
    if (!key.startsWith("intake:") || key === "intake:timing" || !isIntakeFormDraft(record.value)) continue;
    const draft = record.value;
    const medication = data.medications.find((item) => item.id === draft.medicationId);
    const original = key.startsWith("intake:edit:") ? data.intakes.find((item) => item.id === key.slice("intake:edit:".length)) : undefined;
    const previousMed = original && data.medications.find((item) => item.id === original.medicationId);
    if (!belongs(medication) && !belongs(previousMed)) continue;
    try {
      const newDay = dayKey(intakeDraftTimestamp(draft), data.settings.timezone);
      const oldDay = original ? dayKey(original.takenAt, data.settings.timezone) : null;
      const quantity = Number(draft.quantity);
      const valid = draft.quantity.trim() !== "" && Number.isFinite(quantity) && quantity > 0 && quantity <= MAX_INTAKE_QUANTITY;
      if (!valid || !medication) {
        if (belongs(medication) || belongs(previousMed)) draftByDay.set(newDay, { adjustment: draftByDay.get(newDay)?.adjustment ?? 0, countAdjustment: draftByDay.get(newDay)?.countAdjustment ?? 0, incomplete: true });
        continue;
      }
      const update = (day: string, value: number, count: number) => {
        const existing = draftByDay.get(day);
        draftByDay.set(day, { adjustment: (existing?.adjustment ?? 0) + value, countAdjustment: (existing?.countAdjustment ?? 0) + count, incomplete: existing?.incomplete ?? false });
      };
      if (original && oldDay && belongs(previousMed)) update(oldDay, -(unit === "intakes" ? original.quantity : doseMg(original)), -1);
      if (belongs(medication)) update(newDay, unit === "intakes" ? quantity : doseMg({ quantity, strengthMg: medication.strengthMg }), 1);
    } catch { /* An incomplete date cannot be assigned to a tracking day. */ }
  }
  const selectedDraft = draftByDay.get(selected.day);
  const entries = dayIntakes(data, selected.day).filter((entry) => belongs(data.medications.find((medication) => medication.id === entry.medicationId))).map((entry) => ({
    id: entry.id,
    name: data.medications.find((medication) => medication.id === entry.medicationId)?.name ?? entry.medicationName,
    time: new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: data.settings.timezone }).format(new Date(entry.takenAt)),
    amount: `${formatDose(unit === "intakes" ? entry.quantity : doseMg(entry))} ${unitLabel(unit, unit === "intakes" ? entry.quantity : doseMg(entry))}`,
    route: entry.route,
    note: entry.note,
  }));
  const comparisons = [7, 30].map((span) => {
    const window = goalWindow(data, planKey, selected.day, span);
    const recorded = window.filter((item) => item.total !== null);
    const hasDraft = window.some((item) => draftByDay.has(item.day));
    const incomplete = window.some((item) => draftByDay.get(item.day)?.incomplete);
    const projectedDays = window.filter((item) => item.count + (draftByDay.get(item.day)?.countAdjustment ?? 0) > 0);
    return {
      label: span === 7 ? "Last 7 days" : "Last 30 days",
      recorded: recorded.length,
      average: recorded.length ? recorded.reduce((sum, item) => sum + (item.total ?? 0), 0) / recorded.length : null,
      projected: !hasDraft ? undefined : incomplete || !projectedDays.length ? null : projectedDays.reduce((sum, item) => sum + (item.total ?? 0) + (draftByDay.get(item.day)?.adjustment ?? 0), 0) / projectedDays.length,
    };
  });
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
          <strong className={styles.rangeLabel}>Chart Range</strong>
        ) : (
          <div className={styles.sectionHeading}>
            <DialogSubsectionHeader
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
              {n}d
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
          </button>
          {dialog && <span className={styles.windowStep}>{length} days</span>}
          <button
            type="button"
            aria-label={dialog ? `Next ${length} days` : "Next chart period"}
            disabled={end >= today}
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
            key={planKey + selected.day + (animatedDay === selected.day ? "-transition" : "")}
            day={selected}
            unit={unit}
            animate={animatedDay === selected.day}
            onNavigate={onNavigate}
            comparisons={comparisons}
            draftAdjustment={selectedDraft ? (selectedDraft.incomplete ? null : selectedDraft.adjustment) : selected.day === today && draftSummary ? (unit === "intakes" ? draftSummary.quantityAdjustment : draftSummary.adjustment) : undefined}
            entries={entries}
          />
          <hr className={styles.detailRule} />
        </>
      ) : (
        <ChartDayReveal key={planKey + selected.day} animate={animatedDay === selected.day}>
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
        </ChartDayReveal>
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
      <DialogSubsection
        caption="Intake history"
        context="Daily totals"
        detail={length + "-day window"}
        headingId={chartId}
        description="Select a bar to see that day’s entries and compare the logged total with the goal in effect that day."
      >
        {panel}
      </DialogSubsection>
    </div>
  ) : (
    panel
  );
}
