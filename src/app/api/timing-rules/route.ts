import { randomUUID } from "node:crypto";
import { api, jsonBody } from "@/lib/server/api";
import { mutateState } from "@/lib/server/store";
import { saveTimingRule, timingRuleInput } from "@/lib/server/timing-rules";

export function POST(request: Request) {
  return api(
    request,
    async () => {
      const rule = {
        ...timingRuleInput.parse(await jsonBody(request)),
        id: randomUUID(),
      };
      return mutateState((state) => saveTimingRule(state, rule, false));
    },
    { mutation: true },
  );
}
