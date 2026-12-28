import { api, jsonBody } from "@/lib/server/api";
import { mutateState } from "@/lib/server/store";
import { applyEventCommand, eventCommand } from "@/lib/server/journal-events";

export function POST(request: Request) {
  return api(
    request,
    async () => {
      const command = eventCommand.parse(
        await jsonBody(request, { maxBytes: 192 * 1024 }),
      );
      const now = new Date();
      return mutateState((state) => applyEventCommand(state, command, now));
    },
    { mutation: true },
  );
}
