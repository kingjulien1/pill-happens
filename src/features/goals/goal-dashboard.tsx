"use client";

import { ComparisonPanel } from "@/features/comparisons/comparison-panel";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CalendarClock,
  ChevronRight,
  History,
  Route,
} from "lucide-react";
import { LibraryCreateAction } from "@/components/buttons/library-create-action";


import { MedicationGlyph } from "@/features/medications/medication-icon";
import { MedicationCategoryGlyph } from "@/features/medications/medication-category-glyph";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import { formatDay, formatDose, type AppData, type Goal } from "@/lib/domain";
import { GoalCheckIn } from "./day-goals";
import { GoalRecap } from "./goal-recap";
import {
  featuredCheckpoint,
  goalDayReadings,
  goalHistory,
} from "./lib/goal-progress";
import {
  goalHref,
  goalLimit,
  goalPlanKey,
  goalTargetName,
  goalUnit,
  unitLabel,
} from "./lib/goal-target";
import styles from "./goals-page.module.css";

export function GoalDashboard({
  data,
  today,
  onAdd,
}: {
  data: AppData;
  today: string;
  onAdd: () => void;
}) {
  const [phaseFilter, setPhaseFilter] = useState<"active" | "upcoming" | "ended" | null>(null);
  const rows = useMemo(() => goalDayReadings(data, today), [data, today]);
  const inactive = useMemo(() => {
    const current = new Set(rows.map((row) => row.key));
    const histories = new Map<string, Goal[]>();
    const medications = new Map(data.medications.map((med) => [med.id, med]));
    for (const goal of goalHistory(data.goals)) {
      const key = goalPlanKey(goal);
      if (current.has(key)) continue;
      const history = histories.get(key);
      if (history) history.push(goal);
      else histories.set(key, [goal]);
    }
    return Array.from(histories, ([key, history]) => {
      const { phase, goal } = featuredCheckpoint(data, key, today, history);
      const med = goal.medicationId
        ? medications.get(goal.medicationId)
        : undefined;
      return { key, phase, goal, med, name: goalTargetName(goal, med?.name) };
    }).sort(
      (a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key),
    );
  }, [data, rows, today]);
  const count = rows.length + inactive.length;
  return (
    <div
      className={styles.page}
      style={journalDashboardPaint(data.medications)}
    >
      <ComparisonPanel data={data} today={today} />
      <section className={styles.directory} aria-label="Goal plans">
        <h2>Goal plans</h2>
        <div className={styles.phaseFilters} aria-label="Filter plans by date">
          {([
            ["active", "Active", rows.length],
            ["upcoming", "Upcoming", inactive.filter(plan => plan.phase === "upcoming").length],
            ["ended", "Past", inactive.filter(plan => plan.phase === "ended").length],
          ] as const).map(([key, label, amount]) => (
            <button type="button" key={key} aria-pressed={phaseFilter === key} disabled={!amount && phaseFilter !== key}
              onClick={() => setPhaseFilter(phaseFilter === key ? null : key)}>
              <strong>{amount}</strong><span>{label}</span>
            </button>
          ))}
        </div>
      </section>
      <GoalCheckIn data={data} day={today} />
      {(!phaseFilter || phaseFilter === "active") && rows.length > 0 && (
        <GoalRecap data={data} day={today} rows={rows} directory />
      )}
      {(["upcoming", "ended"] as const).map((phase) => {
        const plans = inactive.filter((plan) => plan.phase === phase);
        if (!plans.length || (phaseFilter && phaseFilter !== phase)) return null;
        const upcoming = phase === "upcoming";
        const Icon = upcoming ? CalendarClock : History;
        return (
          <section
            key={phase}
            className={styles.inactive}
            aria-labelledby={phase + "-goals"}
          >
            <h2 id={phase + "-goals"}>
              <Icon />
              {upcoming ? "Upcoming goals" : "Past goals"}{" "}
              <small>{plans.length}</small>
            </h2>
            <ul>
              {plans.map(({ key, goal, name, med }) => {
                const unit = goalUnit(goal);
                const date = upcoming ? goal.startsOn : goal.endsOn;
                return (
                  <li key={key}>
                    <Link href={goalHref(key)}>
                      <span className={styles.planIcon} aria-hidden="true">
                        {goal.category ? (
                          <MedicationCategoryGlyph category={goal.category} />
                        ) : (
                          <MedicationGlyph icon={med?.icon} />
                        )}
                      </span>
                      <span className={styles.planCopy}>
                        <strong>
                          {name}{" "}
                          <small>· {unit === "mg" ? "Dose" : "Count"}</small>
                        </strong>
                        <span>
                          {formatDose(goalLimit(goal))}{" "}
                          {unitLabel(unit, goalLimit(goal))} per day
                        </span>
                        {date && (
                          <time dateTime={date}>
                            {upcoming ? "Starts " : "Ended "}
                            {formatDay(date, {
                              weekday: undefined,
                              year: "numeric",
                            })}
                          </time>
                        )}
                      </span>
                      <ChevronRight
                        className={styles.planArrow}
                        aria-hidden="true"
                        size={17}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {!count && (
        <section className={styles.empty} aria-labelledby="first-goal-title">
          <span className={styles.emptyIcon}>
            <Route aria-hidden="true" />
          </span>
          <h2 id="first-goal-title">Set your first goal</h2>
          <p>
            Choose a daily maximum for a medication or class. Your logged
            intakes and checkpoints will appear here.
          </p>
        </section>
      )}
      <LibraryCreateAction label="Add Goal" note="Choose a daily limit and its start date." onClick={onAdd} />
    </div>
  );
}
