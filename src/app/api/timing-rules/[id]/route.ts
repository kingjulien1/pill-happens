import { api, ApiError, jsonBody } from "@/lib/server/api";
import { mutateState } from "@/lib/server/store";
import { saveTimingRule, timingRuleInput } from "@/lib/server/timing-rules";

type Context = { params: Promise<{ id: string }> };

export function PATCH(request: Request, context: Context) {
  return api(
    request,
    async () => {
      const { id } = await context.params;
      const rule = { ...timingRuleInput.parse(await jsonBody(request)), id };
      return mutateState((state) => saveTimingRule(state, rule, true));
    },
    { mutation: true },
  );
}

export function DELETE(request: Request, context: Context) {
  return api(
    request,
    async () => {
      const { id } = await context.params;
      return mutateState((state) => {
        if (!state.timingRules?.some((rule) => rule.id === id))
          throw new ApiError(404, "This timing rule was removed.");
        state.timingRules = state.timingRules.filter((rule) => rule.id !== id);
      });
    },
    { mutation: true },
  );
}
