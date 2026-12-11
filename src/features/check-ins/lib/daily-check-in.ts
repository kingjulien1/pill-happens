import type { MorningSleep } from "../sleep/lib/morning-sleep";
import type { CheckInRatingScale, EveningEffort } from "./check-in-rating";
import { dayKey, isValidDayKey, toLocalInput } from "@/lib/domain";

/** Shared by the reflection editor and API; other check-in fields stay concise. */
export const WHAT_HELPED_MAX_LENGTH = 800;
export const DAILY_REFLECTION_MAX_LENGTH = 100_000;

export * from "./daily-mood-catalog";
export * from "./daily-mood-search";
import type { DailyMood } from "./daily-mood-catalog";

export const DAILY_CHECK_IN_PERIODS = ["morning", "evening"] as const;
export type DailyCheckInPeriod = (typeof DAILY_CHECK_IN_PERIODS)[number];

/** One personal reflection for a tracking day and period, independent of intakes. */
export type DailyCheckIn = EveningEffort & {
  day: string;
  /** Omitted by legacy Evening records; new saves always specify the period. */
  period?: DailyCheckInPeriod;
  note: string;
  moods: DailyMood[];
  energy: number | null;
  stress: number | null;
  /** Untagged historical ratings retain their original five-point meaning. */
  energyScale?: CheckInRatingScale;
  stressScale?: CheckInRatingScale;
  sleepHours: number | null;
  /** Present only for Morning; absent on legacy records and Evening. */
  morningSleep?: MorningSleep | null;
  /** Evening's intended bedtime for this day; absent on earlier records. */
  bedtime?: string | null;
  helped: string;
  createdAt: string;
  updatedAt: string;
};

export function getCheckInPeriod(checkIn: Pick<DailyCheckIn, "period">) {
  return checkIn.period ?? "evening";
}

export function checkInForDay(
  checkIns: readonly DailyCheckIn[] | undefined,
  day: string,
  period: DailyCheckInPeriod = "evening",
) {
  return checkIns?.find(
    (checkIn) => checkIn.day === day && getCheckInPeriod(checkIn) === period,
  );
}

/**
 * Morning is available for the entire tracking day, beginning at 06:00.
 * Evening becomes available at 17:00 in the journal timezone.
 * Evenings continue after midnight until the journal's 06:00 boundary.
 * Past days stay available for a missed reflection; future days never do.
 */
export function canCheckIn(
  day: string,
  now: Date,
  timeZone: string,
  period: DailyCheckInPeriod = "evening",
) {
  if (!isValidDayKey(day)) return false;
  const today = dayKey(now, timeZone);
  if (day !== today) return day < today;
  if (period === "morning") return true;
  const local = toLocalInput(now, timeZone);
  return local.slice(0, 10) > day || local.slice(11) >= "17:00";
}

const emptyCheckIns: readonly DailyCheckIn[] = [];
const dayLists = new WeakMap<
  readonly { takenAt: string }[],
  WeakMap<readonly DailyCheckIn[], Map<string, string[]>>
>();

/** Include reflection-only days in history, without counting them as intakes. */
export function journalDays(
  intakes: readonly { takenAt: string }[],
  checkIns: readonly DailyCheckIn[] | undefined,
  timeZone: string,
) {
  const records = checkIns ?? emptyCheckIns;
  let byRecords = dayLists.get(intakes);
  if (!byRecords) dayLists.set(intakes, (byRecords = new WeakMap()));
  let byZone = byRecords.get(records);
  if (!byZone) byRecords.set(records, (byZone = new Map()));
  const cached = byZone.get(timeZone);
  if (cached) return [...cached];
  const result = [
    ...new Set([
      ...intakes.map((intake) => dayKey(intake.takenAt, timeZone)),
      ...records.map((checkIn) => checkIn.day).filter(isValidDayKey),
    ]),
  ].sort((a, b) => b.localeCompare(a));
  if (byZone.size >= 2) byZone.delete(byZone.keys().next().value!);
  byZone.set(timeZone, result);
  return [...result];
}
