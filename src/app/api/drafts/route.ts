import { api, ApiError, jsonBody } from "@/lib/server/api";
import { authenticatedJournal } from "@/lib/server/auth";
import { journalRepository } from "@/lib/server/database";
import { draftScope } from "@/lib/server/draft-scope";
import {
  DRAFT_STORAGE_LIMITS,
  sharedDraftKey,
  validDraftRecord,
} from "@/lib/journal-drafts";
import { z } from "zod";

async function owner(request: Request) {
  const id = await authenticatedJournal();
  // A tab can outlive a session change on another tab. Never accept its old workspace.
  if (!id || request.headers.get("x-draft-scope") !== draftScope(id))
    throw new ApiError(403, "Reopen your journal to sync drafts.");
  return id;
}

export function GET(request: Request) {
  return api(request, async () => {
    const known = request.headers.get("if-none-match");
    const document = await journalRepository().readDrafts(
      await owner(request),
      known && /^"\d+"$/.test(known) ? Number(known.slice(1, -1)) : undefined,
    );
    return (
      document ??
      new Response(null, {
        status: 304,
        headers: { "Cache-Control": "private, no-store" },
      })
    );
  });
}

const patch = z
  .object({
    version: z.number().int().nonnegative(),
    changes: z.record(z.string().refine(sharedDraftKey), z.unknown()),
  })
  .strict();
export function PATCH(request: Request) {
  return api(
    request,
    async () => {
      const id = await owner(request);
      const { version, changes } = patch.parse(
        await jsonBody(request, {
          maxBytes: DRAFT_STORAGE_LIMITS.workspace + 8192,
        }),
      );
      const repo = journalRepository();
      const current = (await repo.readDrafts(id))!;
      const conflict = () =>
        new ApiError(409, "Drafts have changed. Refresh and retry.");
      if (version !== current.version) throw conflict();
      const drafts = { ...current.drafts };
      for (const [key, record] of Object.entries(changes)) {
        if (record === null) delete drafts[key];
        else if (validDraftRecord(key, record))
          drafts[key] = {
            updatedAt: record.updatedAt,
            value: record.value,
            ...(record.revision && { revision: record.revision }),
          };
        else throw new ApiError(400, "Invalid form draft.");
      }
      if (
        Object.keys(drafts).length > 128 ||
        Buffer.byteLength(JSON.stringify(drafts)) >
          DRAFT_STORAGE_LIMITS.workspace
      )
        throw new ApiError(
          413,
          "Draft storage is full. Finish or discard an unused draft.",
        );
      if (!(await repo.writeDrafts(id, version, drafts))) throw conflict();
      return { version: version + 1 };
    },
    { mutation: true },
  );
}
