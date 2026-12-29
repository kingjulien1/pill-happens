import { z } from "zod";
import { api, ApiError, jsonBody } from "@/lib/server/api";
import { authenticatedJournal } from "@/lib/server/auth";
import { journalRepository } from "@/lib/server/database";
import {
  journalHeadlines,
  generateHeadlines,
} from "@/lib/server/journal-headlines";

export const runtime = "nodejs";
export const maxDuration = 60;
const schema = z.object({
  pages: z
    .array(z.object({ day: z.iso.date(), revision: z.string().min(1).max(40) }))
    .min(1)
    .max(4)
    .refine((rows) => new Set(rows.map((r) => r.day)).size === rows.length),
});

export function POST(request: Request) {
  return api(
    request,
    async () => {
      const journalId = await authenticatedJournal();
      if (!journalId) throw new ApiError(401, "Please sign in.");
      const { pages } = schema.parse(
        await jsonBody(request, { maxBytes: 2048 }),
      );
      const key = process.env.OPENAI_API_KEY?.trim();
      return journalHeadlines(
        journalRepository(),
        journalId,
        pages,
        key ? (notes) => generateHeadlines(notes, key) : undefined,
      );
    },
    { mutation: true },
  );
}
