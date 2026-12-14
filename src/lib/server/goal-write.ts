import { checkpointConflict } from "@/features/goals/lib/checkpoint-dates";
import { goalPlanKey } from "@/features/goals/lib/goal-target";
import { shiftDayKey, type AppData, type Goal } from "@/lib/domain";
import type { z } from "zod";
import type { goalSchema } from "./validation";
import { ApiError } from "./api-error";

function requireRotationMedication(state: AppData, medicationId?: string) {
  if (
    medicationId &&
    !state.medications.some((m) => m.id === medicationId && !m.archived)
  )
    throw new ApiError(400, "Choose a medication in your rotation.");
}

/** Recompute linked end dates inside the journal mutation, including after delete or undo. */
export function updateCheckpointDates(state: AppData, keys: Set<string>) {
  for (const key of keys) {
    const ordered = state.goals
      .filter((g) => goalPlanKey(g) === key)
      .sort((a, b) => a.startsOn.localeCompare(b.startsOn));
    for (const [index, goal] of ordered.entries()) {
      if (goal.endsOn && !goal.autoEndsOn) continue;
      const next = ordered[index + 1];
      if (next && next.startsOn > goal.startsOn) {
        goal.endsOn = shiftDayKey(next.startsOn, -1);
        goal.autoEndsOn = true;
      } else if (goal.autoEndsOn) {
        goal.endsOn = null;
        delete goal.autoEndsOn;
      }
    }
  }
}

function checkDates(state: AppData, goal: Goal) {
  const conflict = checkpointConflict(state.goals, goal);
  if (conflict) throw new ApiError(409, conflict);
}

export function addGoal(state: AppData, goal: Goal) {
  requireRotationMedication(state, goal.medicationId);
  if (state.goals.length >= 10_000)
    throw new ApiError(400, "Your goal list has reached its limit.");
  checkDates(state, goal);
  state.goals.push(goal);
  updateCheckpointDates(state, new Set([goalPlanKey(goal)]));
}

export function editGoal(
  state: AppData,
  id: string,
  input: z.infer<typeof goalSchema>,
) {
  const index = state.goals.findIndex((g) => g.id === id);
  const previous = state.goals[index];
  if (!previous) throw new ApiError(404, "This goal was not found.");
  if (input.medicationId !== previous.medicationId)
    requireRotationMedication(state, input.medicationId);
  // Replacing the editable fields drops the old target or unit when either changes.
  const goal = { ...input, id, createdAt: previous.createdAt };
  const dateChange =
    goal.startsOn !== previous.startsOn ||
    goalPlanKey(goal) !== goalPlanKey(previous) ||
    goal.endsOn !== (previous.autoEndsOn ? null : previous.endsOn);
  if (dateChange) checkDates(state, goal);
  state.goals[index] = goal;
  updateCheckpointDates(
    state,
    new Set([goalPlanKey(previous), goalPlanKey(goal)]),
  );
}
