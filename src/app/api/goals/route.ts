import { randomUUID } from "node:crypto";
import { api, jsonBody } from "@/lib/server/api";
import { addGoal } from "@/lib/server/goal-write";
import { mutateStateWithUndo } from "@/lib/server/store";
import { goalSchema } from "@/lib/server/validation";

export const runtime = "nodejs";

export function POST(request: Request) {
  return api(
    request,
    async () => {
      const input = goalSchema.parse(await jsonBody(request));
      const goal = {
        ...input,
        id: randomUUID(),
        createdAt: new Date().toISOString(),
      };
      return mutateStateWithUndo({ kind: "goal", id: goal.id }, (state) =>
        addGoal(state, goal),
      );
    },
    { mutation: true },
  );
}
