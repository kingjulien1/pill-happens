import { api, ApiError, jsonBody } from "@/lib/server/api";
import { goalPlanKey } from "@/features/goals/lib/goal-target";
import { editGoal, updateCheckpointDates } from "@/lib/server/goal-write";
import { mutateStateWithUndo } from "@/lib/server/store";
import { goalSchema } from "@/lib/server/validation";

export const runtime = "nodejs";

export function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return api(
    request,
    async () => {
      const { id } = await context.params;
      const input = goalSchema.parse(await jsonBody(request));
      return mutateStateWithUndo({ kind: "goal", id }, (state) =>
        editGoal(state, id, input),
      );
    },
    { mutation: true },
  );
}

export function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return api(
    request,
    async () => {
      const { id } = await context.params;
      return mutateStateWithUndo({ kind: "goal", id }, (state) => {
        const index = state.goals.findIndex((item) => item.id === id);
        if (index < 0) throw new ApiError(404, "This goal was not found.");
        const [removed] = state.goals.splice(index, 1);
        updateCheckpointDates(state, new Set([goalPlanKey(removed)]));
      });
    },
    { mutation: true },
  );
}