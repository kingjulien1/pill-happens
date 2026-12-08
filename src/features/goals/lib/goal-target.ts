import {
  getMedicationCategory,
  type MedicationCategory,
} from "@/features/medications/lib/medication-categories";

export type GoalTarget =
  | { medicationId: string; category?: never }
  | { category: MedicationCategory; medicationId?: never };

export type GoalMaximum =
  | { dailyLimitMg: number; dailyLimitIntakes?: never }
  | { dailyLimitIntakes: number; dailyLimitMg?: never };

export type GoalUnit = "mg" | "intakes";

export function goalUnit(goal: GoalMaximum): GoalUnit {
  return goal.dailyLimitIntakes !== undefined ? "intakes" : "mg";
}

export function goalLimit(goal: GoalMaximum): number {
  return goal.dailyLimitMg ?? goal.dailyLimitIntakes;
}

export function unitLabel(unit: GoalUnit, amount?: number | null) {
  return unit === "intakes" && amount === 1 ? "intake" : unit;
}

export function goalTargetName(target: GoalTarget, medicationName?: string) {
  return target.category
    ? getMedicationCategory(target.category).label
    : (medicationName ?? "Medication");
}

/** Each target and unit has its own checkpoint history. */
export function goalPlanKey(goal: GoalTarget & GoalMaximum) {
  const subject = goal.category ? "class:" + goal.category : goal.medicationId;
  return goalUnit(goal) === "intakes" ? "count:" + subject : subject;
}

export function goalHref(key: string, day?: string) {
  return (
    "/goals/" +
    encodeURIComponent(key) +
    (day ? "?" + new URLSearchParams({ day }) : "")
  );
}
