import { builtInJournalReview } from "@/features/journal/lib/journal-enhancement";
import { neon } from "@neondatabase/serverless";
import { createPostgresJournalRepository } from "@/lib/server/journal-repository";
import {
  builtInReviewTargets,
  journalEditingAuthorized,
  runJournalEditing,
} from "@/lib/server/journal-editing";
import { generateOpenAIJournalEnhancement } from "@/lib/server/journal-enhancement-openai";
import { isJournalId } from "@/lib/server/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  if (
    !journalEditingAuthorized(
      request.headers.get("authorization"),
      process.env.CRON_SECRET,
    )
  )
    return Response.json({ error: "Unauthorized." }, { status: 401, headers });
  const journalId = process.env.JOURNAL_EDITING_JOURNAL_ID?.trim();
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const databaseUrl = process.env.DATABASE_URL;
  if ((journalId && !isJournalId(journalId)) || !databaseUrl)
    return Response.json(
      { error: "Daily journal editing is not configured." },
      { status: 503, headers },
    );
  try {
    const sql = neon(databaseUrl);
    const repository = createPostgresJournalRepository(
      async (text, parameters) => await sql.query(text, parameters),
    );
    // A configured journal stays the sole target of the external editor. Without
    // that configuration, signed-in owners can opt into the built-in editor.
    const targets = journalId
      ? [journalId]
      : await builtInReviewTargets((text) => sql.query(text));
    const started = Date.now();
    const report = {
      reviewed: 0,
      changed: 0,
      skipped: 0,
      failed: 0,
      remaining: 0,
      busy: false,
    };
    for (const id of targets) {
      if (Date.now() - started > 230_000) break;
      try {
        const batch = await runJournalEditing({
          repository,
          journalId: id,
          suggestionsOnly: true,
          generate: async (input) =>
            journalId && apiKey
              ? generateOpenAIJournalEnhancement({
                  ...input,
                  apiKey,
                  model: process.env.JOURNAL_EDITING_MODEL?.trim() || undefined,
                })
              : builtInJournalReview(input),
        });
        for (const key of [
          "reviewed",
          "changed",
          "skipped",
          "failed",
          "remaining",
        ] as const)
          report[key] += batch[key];
        report.busy ||= batch.busy;
      } catch {
        report.failed++;
      }
    }
    return Response.json(report, {
      headers,
      status: report.failed > 0 ? 207 : 200,
    });
  } catch {
    return Response.json(
      {
        error:
          "Daily journal editing could not finish. Your saved writing was kept.",
      },
      { status: 500, headers },
    );
  }
}
