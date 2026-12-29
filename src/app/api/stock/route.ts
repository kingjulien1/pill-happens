import { api, jsonBody } from "@/lib/server/api";
import { mutateState } from "@/lib/server/store";
import { applyStockCommand, stockCommand } from "@/lib/server/medication-stock";

export function POST(request: Request) {
  return api(
    request,
    async () => {
      const command = stockCommand.parse(await jsonBody(request));
      const revision = crypto.randomUUID();
      const at = new Date().toISOString();
      return mutateState((state) =>
        applyStockCommand(state, command, revision, at),
      );
    },
    { mutation: true },
  );
}
