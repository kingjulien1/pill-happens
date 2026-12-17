import { api, jsonBody } from "@/lib/server/api";
import { JSON_BODY_LIMITS } from "@/lib/server/json-body";
import { mutateState } from "@/lib/server/store";
import { saveSubstance, substanceInput } from "@/lib/server/substance-library";

export function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return api(
    request,
    async () => {
      const { id } = await params;
      const input = substanceInput.parse(
        await jsonBody(request, { maxBytes: JSON_BODY_LIMITS.substance }),
      );
      return mutateState((state) => saveSubstance(state, input, id));
    },
    { mutation: true },
  );
}
