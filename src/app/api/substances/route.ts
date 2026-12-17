import { api, jsonBody } from "@/lib/server/api";
import { JSON_BODY_LIMITS } from "@/lib/server/json-body";
import { mutateState } from "@/lib/server/store";
import { saveSubstance, substanceInput } from "@/lib/server/substance-library";

export function POST(request: Request) {
  return api(
    request,
    async () => {
      const input = substanceInput.parse(
        await jsonBody(request, { maxBytes: JSON_BODY_LIMITS.substance }),
      );
      return mutateState((state) => saveSubstance(state, input));
    },
    { mutation: true },
  );
}
