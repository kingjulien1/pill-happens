import { authenticatedJournal } from "@/lib/server/auth";
import { builtInJournalReview } from "@/features/journal/lib/journal-enhancement";
import { z } from "zod";
import { api, ApiError, jsonBody } from "@/lib/server/api";
import { defaultReviewPreferences } from "@/features/journal/lib/journal-editing";
import { mutateState, readState } from "@/lib/server/store";
import { isValidDayKey } from "@/lib/domain";
import { DAILY_REFLECTION_MAX_LENGTH } from "@/features/check-ins/lib/daily-check-in";
import { dailyJournalForDay } from "@/features/journal/lib/daily-journal";
import {
  journalEditingContext,
  journalNoteHash,
} from "@/lib/server/journal-editing";
import { generateOpenAIJournalEnhancement } from "@/lib/server/journal-enhancement-openai";
import { JSON_BODY_LIMITS } from "@/lib/server/json-body";

export const runtime = "nodejs";
const schema = z
  .object({
    day: z.string().refine(isValidDayKey),
    note: z.string().min(1).max(DAILY_REFLECTION_MAX_LENGTH),
  })
  .strict();

export function POST(request: Request) {
  return api(
    request,
    async () => {
      const { day, note } = schema.parse(
        await jsonBody(request, { maxBytes: JSON_BODY_LIMITS.dailyCheckIn }),
      );
      const apiKey = process.env.OPENAI_API_KEY?.trim();
      const state = await readState();
      const page = dailyJournalForDay(state.dailyCheckIns, day);
      if (
        !(state.journalEditing?.preferences ?? defaultReviewPreferences).enabled
      )
        throw new ApiError(409, "Writing review is switched off.");
      const record =
        page ?? state.dailyCheckIns?.find((entry) => entry.day === day);
      const context = record
        ? journalEditingContext(state, { ...record, note })
        : { day, note, timezone: state.settings.timezone };
      try {
        const result = apiKey
          ? await generateOpenAIJournalEnhancement({
              ...context,
              apiKey,
              ...(process.env.JOURNAL_EDITING_MODEL?.trim()
                ? { model: process.env.JOURNAL_EDITING_MODEL.trim() }
                : {}),
            })
          : builtInJournalReview(context);
        const sourceHash = journalNoteHash(note);
        if (page?.note === note)
          await mutateState((current) => {
            const prefs =
              current.journalEditing?.preferences ?? defaultReviewPreferences;
            const latest = dailyJournalForDay(current.dailyCheckIns, day);
            if (
              !prefs.enabled ||
              latest?.note !== note ||
              JSON.stringify(context) !==
                JSON.stringify(journalEditingContext(current, latest))
            )
              return;
            const review = (current.journalEditing ??= { revisions: [] });
            (review.suggestions ??= {})[day] = {
              ...result,
              sourceHash,
              outputHash: journalNoteHash(result.markdown),
            };
          });
        return { ...result, sourceHash };
      } catch {
        throw new ApiError(
          422,
          "A safe suggestion could not be prepared. Your original is unchanged.",
        );
      }
    },
    { mutation: true },
  );
}

const daySchema = z.string().refine(isValidDayKey);
const changeSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("preference"),
    key: z.enum(["enabled", "automatic", "includeCheckIns"]),
    value: z.boolean(),
  }),
  z.object({
    action: z.literal("daily-action"),
    value: z.enum(["suggest", "summary", "writing", "both"]),
  }),
  z.object({
    action: z.literal("dismiss"),
    day: daySchema,
    sourceHash: z.string().length(64),
  }),
]);

export function GET(request: Request) {
  return api(request, async () => {
    const day = daySchema.parse(new URL(request.url).searchParams.get("day"));
    const state = await readState();
    const preferences =
      state.journalEditing?.preferences ?? defaultReviewPreferences;
    const candidate = state.journalEditing?.suggestions?.[day];
    const page = dailyJournalForDay(state.dailyCheckIns, day);
    const suggestion =
      preferences.enabled &&
      candidate &&
      !candidate.dismissed &&
      page &&
      candidate.sourceHash === journalNoteHash(page.note)
        ? { ...candidate, source: page.note }
        : null;
    const scheduled = Boolean(
      (process.env.CRON_SECRET?.length ?? 0) >= 32 &&
      process.env.DATABASE_URL &&
      (!process.env.JOURNAL_EDITING_JOURNAL_ID?.trim() ||
        (await authenticatedJournal()) ===
          process.env.JOURNAL_EDITING_JOURNAL_ID.trim()),
    );
    return {
      preferences,
      suggestion,
      scheduled,
      builtIn: !process.env.OPENAI_API_KEY?.trim(),
    };
  });
}

export function PATCH(request: Request) {
  return api(
    request,
    async () => {
      const change = changeSchema.parse(await jsonBody(request));
      const state = await mutateState((data) => {
        const review = (data.journalEditing ??= { revisions: [] });
        if (change.action === "daily-action") {
          review.preferences = {
            ...defaultReviewPreferences,
            ...review.preferences,
            dailyAction: change.value,
            applyFrom: new Date().toISOString(),
          };
        } else if (change.action === "preference") {
          if (
            change.key === "includeCheckIns" &&
            change.value !== Boolean(review.preferences?.includeCheckIns)
          )
            delete review.suggestions;
          review.preferences = {
            ...defaultReviewPreferences,
            ...review.preferences,
            [change.key]: change.value,
            ...(change.value &&
            (change.key === "automatic" || change.key === "enabled")
              ? { applyFrom: new Date().toISOString() }
              : {}),
          };
        } else {
          const candidate = review.suggestions?.[change.day];
          if (candidate?.sourceHash === change.sourceHash)
            candidate.dismissed = true;
        }
      });
      return {
        preferences:
          state.journalEditing?.preferences ?? defaultReviewPreferences,
      };
    },
    { mutation: true },
  );
}
