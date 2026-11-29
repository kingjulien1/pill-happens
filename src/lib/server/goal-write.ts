import type { AppData, Goal } from "@/lib/domain";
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

export function addGoal(state: AppData, goal: Goal) {
  requireRotationMedication(state, goal.medicationId);
  if (state.goals.length >= 10_000)
    throw new ApiError(400, "Your goal list has reached its limit.");
  state.goals.push(goal);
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
  state.goals[index] = { ...input, id, createdAt: previous.createdAt };
}
