"use client";

import { useMemo } from "react";
import { GoalJourney } from "./goal-journey";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Layers2, Plus, Route, Sprout } from "lucide-react";
import { PageHeading } from "@/components/layout/page-heading";
import { DialogPrimaryButton } from "@/components/buttons/dialog-primary-button";
import { goalHref, goalPlanKey, goalTargetName, goalUnit } from "./lib/goal-target";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import { goalHistory } from "./lib/goal-progress";
import { goalForDay, isValidDayKey, type AppData, type Goal } from "@/lib/domain";
import styles from "./goals-page.module.css";

export function GoalDashboard({
  data,
  today,
  onAdd,
  onEdit,
  onRemove,
}: {
  data: AppData;
  today: string;
  onAdd: (id?: string) => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const search = useSearchParams(),
    router = useRouter();
  const plans = useMemo(() => {
    const groups = new Map<string, Goal[]>();
    for (const goal of goalHistory(data.goals)) {
      const group = groups.get(goalPlanKey(goal));
      if (group) group.push(goal);
      else groups.set(goalPlanKey(goal), [goal]);
    }
    const names = new Map(data.medications.map((m) => [m.id, m.name]));
    return Array.from(groups, ([id, history]) => ({
      id,
      history,
      name: goalTargetName(
        history[0],
        names.get(history[0].medicationId ?? ""),
      ),
      unit: goalUnit(history[0]),
      current: !!goalForDay(data, id, today),
    })).sort(
      (a, b) =>
        Number(b.current) - Number(a.current) || a.name.localeCompare(b.name),
    );
  }, [data, today]);

  const selected =
    plans.find(
      (p) => p.id === (search.get("plan") ?? search.get("medication")),
    ) ?? plans[0];
  const day = search.get("day");
  const focusDay = day && isValidDayKey(day) && day <= today ? day : null;
  const currentPlans = plans.filter((plan) => plan.current).length;
  return (
    <div className={styles.page} style={journalDashboardPaint(data.medications)}>
      <PageHeading
        title="Goals"
        context={
          plans.length
            ? `${currentPlans} current · ${plans.length} ${plans.length === 1 ? "plan" : "plans"}`
            : "At your pace"
        }
        icon={<Sprout />}
        actions={
          selected ? (
            <button
              type="button"
              className={styles.newGoal}
              onClick={() => onAdd()}
            >
              <Plus size={15} /> New goal
            </button>
          ) : undefined
        }
      />
      {selected ? (
        <>
          {plans.length > 1 && (
            <div className={styles.picker}>
              <label htmlFor="goal-medication">
                <Layers2 aria-hidden="true" size={15} /> Viewing
              </label>
              <div className={styles.selectWrap}>
                <select
                  id="goal-medication"
                  value={selected.id}
                  onChange={(e) =>
                    router.replace(
                      goalHref(e.target.value, focusDay ?? undefined),
                      { scroll: false },
                    )
                  }
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.unit}/day
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden="true" size={15} />
              </div>
            </div>
          )}
          <GoalJourney
            key={selected.id + ":" + focusDay}
            data={data}
            planKey={selected.id}
            today={today}
            focusDay={focusDay}
            history={selected.history}
            actions={{ onAdd, onEdit, onRemove }}
          />
        </>
      ) : (
        <section className={styles.empty} aria-labelledby="first-goal-title">
          <span className={styles.emptyIcon}>
            <Route aria-hidden="true" />
          </span>
          <h2 id="first-goal-title">Set your first checkpoint.</h2>
          <p>
            Choose a medication or class and a daily maximum. Your chart will
            compare it with the intakes you log, one day at a time.
          </p>
          <DialogPrimaryButton
            type="button"
            className="w-full"
            leadingIcon={<Sprout />}
            trailingIcon={null}
            onClick={() => onAdd()}
          >
            Set your first goal
          </DialogPrimaryButton>
        </section>
      )}
    </div>
  );
}
