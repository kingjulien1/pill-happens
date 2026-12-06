import { z } from "zod";
import { api, ApiError, jsonBody } from "@/lib/server/api";
import { readState } from "@/lib/server/store";
import { isValidDayKey } from "@/lib/domain";
import { DAILY_REFLECTION_MAX_LENGTH } from "@/features/check-ins/lib/daily-check-in";
import { dailyJournalForDay } from "@/features/journal/lib/daily-journal";
import { journalEditingContext } from "@/lib/server/journal-editing";
import { generateOpenAIJournalEnhancement } from "@/lib/server/journal-enhancement-openai";
import { JSON_BODY_LIMITS } from "@/lib/server/json-body";

export const runtime = "nodejs";
const schema = z.object({ day: z.string().refine(isValidDayKey), note: z.string().trim().min(1).max(DAILY_REFLECTION_MAX_LENGTH) }).strict();

export function POST(request: Request) {
  return api(request, async () => {
    const { day, note } = schema.parse(await jsonBody(request, { maxBytes: JSON_BODY_LIMITS.dailyCheckIn }));
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) throw new ApiError(503, "Writing suggestions are not configured. Your original is safe.");
    const state = await readState();
    const page = dailyJournalForDay(state.dailyCheckIns, day);
    const context = page ? journalEditingContext(state, { ...page, note }) : { day, note, timezone: state.settings.timezone };
    try {
      return await generateOpenAIJournalEnhancement({ ...context, apiKey, ...(process.env.JOURNAL_EDITING_MODEL?.trim() ? { model: process.env.JOURNAL_EDITING_MODEL.trim() } : {}) });
    } catch {
      throw new ApiError(422, "A safe suggestion could not be prepared. Your original is unchanged.");
    }
  }, { mutation: true });
}
