import type { DailyCheckIn } from "@/features/check-ins/lib/daily-check-in";
import { isCheckInDraft } from "@/features/check-ins/lib/check-in-draft";

import { validClock, type DayClockAverages } from "./day-clock-averages";

export type DayBoundaryTime = {
  time: string;
  source: "default" | "average" | "saved" | "draft";
};

function resolveClock(
  raw: string | undefined,
  saved: unknown,
  defaultTime: string,
  average?: string | null,
): DayBoundaryTime {
  const fallback: DayBoundaryTime = average
    ? { time: average, source: "average" }
    : { time: defaultTime, source: "default" };
  if (raw !== undefined) {
    if (!raw.trim()) return fallback;
    if (validClock(raw))
      return { time: raw, source: raw === saved ? "saved" : "draft" };
    // An unfinished field must not replace a previously saved, valid clock.
  }
  return validClock(saved) ? { time: saved, source: "saved" } : fallback;
}

/** Display-only personal day markers, independent of the journal's 06:00 reset. */
export function getDayBoundaryTimes({
  morning,
  evening,
  morningDraft,
  eveningDraft,
  averages,
}: {
  morning?: DailyCheckIn;
  evening?: DailyCheckIn;
  morningDraft?: unknown;
  eveningDraft?: unknown;
  averages?: DayClockAverages;
}) {
  return {
    wakeUp: resolveClock(
      isCheckInDraft(morningDraft)
        ? morningDraft.morningSleep?.gotUp
        : undefined,
      morning?.morningSleep?.gotUp,
      "12:30",
      averages?.wakeUp,
    ),
    bedtime: resolveClock(
      isCheckInDraft(eveningDraft) ? eveningDraft.bedtime : undefined,
      evening?.bedtime,
      "23:30",
      averages?.bedtime,
    ),
  };
}
