import { recordedSleepOnset } from "@/features/check-ins/sleep/lib/morning-sleep";
import { shiftDayKey } from "@/lib/domain";
import {
  getCheckInPeriod,
  type DailyCheckIn,
} from "@/features/check-ins/lib/daily-check-in";

export const validClock = (value: unknown): value is string =>
  typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export type DayClockAverages = Readonly<{
  wakeUp: string | null;
  bedtime: string | null;
  fellAsleep: string | null;
}>;
const empty: readonly DailyCheckIn[] = [];
const cache = new WeakMap<
  readonly DailyCheckIn[],
  Map<string, DayClockAverages>
>();

/** Average wall-clock positions on a circle so 23:50 and 00:10 meet at midnight. */
function meanClock(readings: string[]): string | null {
  let x = 0;
  let y = 0;
  const radiansPerMinute = (2 * Math.PI) / 1440;
  for (const clock of readings) {
    const minutes = Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
    x += Math.cos(minutes * radiansPerMinute);
    y += Math.sin(minutes * radiansPerMinute);
  }
  // Opposite, equally weighted readings have no meaningful circular mean.
  if (Math.hypot(x, y) < 1e-8) return null;
  const minutes =
    (Math.round(Math.atan2(y, x) / radiansPerMinute) + 1440) % 1440;
  return [Math.floor(minutes / 60), minutes % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

/** Cache each displayed day's preceding 28 completed journal days against its source snapshot. */
export function fourWeekClockAverages(
  records: readonly DailyCheckIn[] = empty,
  day: string,
): DayClockAverages {
  let days = cache.get(records);
  if (!days) cache.set(records, (days = new Map()));
  const previous = days.get(day);
  if (previous) return previous;
  const start = shiftDayKey(day, -28);
  const wakes: string[] = [];
  const onsets: string[] = [];
  const beds: string[] = [];
  for (const entry of records) {
    if (entry.day < start || entry.day >= day) continue;
    if (getCheckInPeriod(entry) === "morning") {
      const onset = recordedSleepOnset(entry.morningSleep);
      if (onset) onsets.push(onset);
      if (validClock(entry.morningSleep?.gotUp))
        wakes.push(entry.morningSleep.gotUp);
    } else if (validClock(entry.bedtime)) {
      beds.push(entry.bedtime);
    }
  }
  const result = Object.freeze({
    wakeUp: meanClock(wakes),
    bedtime: meanClock(beds),
    fellAsleep: meanClock(onsets),
  });
  days.set(day, result);
  return result;
}
