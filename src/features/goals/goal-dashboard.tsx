"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  CalendarClock,
  ChevronRight,
  FlagTriangleRight,
  History,
  Plus,
  Route,
  Sprout,
} from "lucide-react";
import { PageHeading } from "@/components/layout/page-heading";
import { DialogPrimaryButton } from "@/components/buttons/dialog-primary-button";
import { MedicationGlyph } from "@/features/medications/medication-icon";
import { MedicationCategoryGlyph } from "@/features/medications/medication-category-glyph";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import { formatDay, formatDose, type AppData, type Goal } from "@/lib/domain";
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
  const rows = goalDayReadings(data, today);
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
      <PageHeading
        title="Goals"
        context={count ? `${rows.length} current · ${count} total` : undefined}
        icon={<FlagTriangleRight />}
        actions={
          count > 0 && (
            <button type="button" className={styles.newGoal} onClick={onAdd}>
              <Plus size={15} /> New goal
            </button>
          )
        }
      />
      {rows.length > 0 && (
        <GoalRecap data={data} day={today} rows={rows} directory />
      )}
      {(["upcoming", "ended"] as const).map((phase) => {
        const plans = inactive.filter((plan) => plan.phase === phase);
        if (!plans.length) return null;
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
          <DialogPrimaryButton
            type="button"
            className="w-full"
            leadingIcon={<Sprout />}
            trailingIcon={null}
            onClick={onAdd}
          >
            Create a goal
          </DialogPrimaryButton>
        </section>
      )}
    </div>
  );
}
