import { z } from "zod";
import {
  canCheckIn,
  checkInForDay,
  WHAT_HELPED_MAX_LENGTH,
} from "@/features/check-ins/lib/daily-check-in";
import { emptyMorningSleep } from "@/features/check-ins/sleep/lib/morning-sleep";
import { isValidDayKey, type AppData } from "@/lib/domain";
import { DailyCheckInSaveError } from "./daily-check-ins";

const base = { day: z.string().refine(isValidDayKey) };
const score = z.number().int().min(1).max(10).nullable();
const reminders = z.string().max(WHAT_HELPED_MAX_LENGTH);
export const detailEdit = z.discriminatedUnion("period", [
  z.strictObject({
    ...base,
    period: z.literal("morning"),
    previous: score,
    value: score,
  }),
  z.strictObject({
    ...base,
    period: z.literal("evening"),
    previous: reminders,
    value: reminders,
  }),
]);

/** Compare the edited field inside the atomic mutation. A newer journal paragraph,
 * imported sleep report or mood list must survive an edit from an open reader. */
export function saveCheckInDetail(
  state: AppData,
  edit: z.infer<typeof detailEdit>,
  now: Date,
) {
  const entry = checkInForDay(state.dailyCheckIns, edit.day, edit.period);
  if (
    !entry ||
    !canCheckIn(edit.day, now, state.settings.timezone, edit.period)
  )
    throw new DailyCheckInSaveError("This check-in is unavailable.", 409);
  const old =
    edit.period === "morning"
      ? (entry.morningSleep?.restfulness ?? null)
      : entry.helped;
  if (old === edit.value) return;
  if (old !== edit.previous)
    throw new DailyCheckInSaveError(
      "This detail was changed elsewhere. Compare the saved value before saving your edit.",
      409,
    );
  const updates =
    edit.period === "morning"
      ? {
          morningSleep: {
            ...(entry.morningSleep ?? emptyMorningSleep()),
            restfulness: edit.value,
            ...(entry.morningSleep?.importOrigins && {
              importOrigins: {
                ...entry.morningSleep.importOrigins,
                restfulness:
                  edit.value === null
                    ? ("missing" as const)
                    : ("entered" as const),
              },
            }),
          },
        }
      : { helped: edit.value };
  const updatedAt = new Date(
    Math.max(now.getTime(), (Date.parse(entry.updatedAt) || 0) + 1),
  ).toISOString();
  state.dailyCheckIns = state.dailyCheckIns?.map((r) =>
    r === entry ? { ...r, ...updates, updatedAt } : r,
  );
}
