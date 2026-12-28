import { z } from "zod";
import { api, ApiError, jsonBody } from "@/lib/server/api";
import { mutateState } from "@/lib/server/store";
import { groups } from "@/features/comparisons/references";

const fields = z.object({
  limit: z.number().positive().finite(),
  reviewLock: z.boolean(),
});
const command = z.object({
  group: z.enum(groups),
  previous: fields.nullable(),
  next: fields.nullable(),
});
export function POST(request: Request) {
  return api(
    request,
    async () => {
      const { group, previous, next } = command.parse(await jsonBody(request));
      return mutateState((state) => {
        const current = state.comparisonGoals?.find(
          (item) => item.group === group,
        );
        if (
          current?.limit !== previous?.limit ||
          current?.reviewLock !== previous?.reviewLock
        )
          throw new ApiError(
            409,
            "This goal changed. Refresh and review it again.",
          );
        const others = (state.comparisonGoals ?? []).filter(
          (item) => item.group !== group,
        );
        state.comparisonGoals = next ? [...others, { group, ...next }] : others;
      });
    },
    { mutation: true },
  );
}
