import { encodeJournalSnapshot } from "@/lib/journal-snapshot";
import { collectionBatch } from "@/lib/server/workspace-collections";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { api } from "@/lib/server/api";
import {
  authenticatedJournal,
  cookieOptions,
  sessionCookieForRefresh,
  SESSION_COOKIE,
} from "@/lib/server/auth";
import { readJournalState } from "@/lib/server/journal-state";
import { journalRepository } from "@/lib/server/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Revalidate private browser copies before every reuse. A matching production
 * revision avoids reading the JSONB history column, even on a full page reload.
 * Authenticate before comparing tags, including on the 304 path. */
export function GET(request: Request) {
  return api(request, async () => {
    const id = await authenticatedJournal();
    if (!id)
      return new NextResponse(null, {
        status: 401,
        headers: { "Cache-Control": "no-store" },
      });
    const repo = journalRepository();
    const workspace =
      new URL(request.url).searchParams.get("view") === "workspace";
    const known = workspace && new URL(request.url).searchParams.has("changes")
      ? request.headers.get("x-journal-collections") : null;
    const encode = workspace ? encodeJournalSnapshot : JSON.stringify;
    // Read the revision first so a racing write can only cause an extra reload.
    const version = await repo.stateVersion?.(id);
    let json: string | undefined;
    if (version == null) json = encode(await readJournalState(repo, id));
    const hash = createHash("sha256")
      .update(
        JSON.stringify([
          id,
          workspace,
          process.env.VERCEL_GIT_COMMIT_SHA ?? "v1",
          version ?? json,
        ]),
      )
      .digest("base64url");
    const etag = `W/"${hash}"`;
    const headers = {
      "Cache-Control": workspace && !known
        ? "private, no-cache, must-revalidate"
        : "private, no-store",
      Vary: "Cookie",
      "X-Content-Type-Options": "nosniff",
      "X-Journal-Format": workspace ? "collections-v1" : "json",
      ETag: etag,
      "Content-Type": workspace
        ? "text/plain; charset=utf-8"
        : "application/json",
    };
    const matches = request.headers
      .get("if-none-match")
      ?.split(",")
      .some((tag) => tag.trim() === etag);
    let response: NextResponse;
    if (matches) {
      response = new NextResponse(null, { status: 304, headers });
    } else {
      json ??= encode(await readJournalState(repo, id));
      if (workspace) {
        const batch = collectionBatch(json, known);
        response = new NextResponse(batch.body, { headers });
        response.headers.set("X-Journal-Collections", JSON.stringify(batch.versions));
      } else {
        response = new NextResponse(json, { headers });
      }
    }
    const token = await sessionCookieForRefresh();
    if (token) response.cookies.set(SESSION_COOKIE, token, cookieOptions());
    return response;
  });
}
