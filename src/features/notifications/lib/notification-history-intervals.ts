import { dayKey, fromLocalInput, shiftDayKey } from "@/lib/domain";

const minute = 60_000;
const windows = [30, 60, 150, 300, 600, 1200, 1440] as const;

/** Calendar arithmetic matters here: a local tracking day can last 23 or 25 hours. */
export function historyDay(instant: number, zone: string) {
  const day = dayKey(new Date(instant), zone);
  return {
    day,
    start: Date.parse(fromLocalInput(day + "T06:00", zone)),
    reset: Date.parse(fromLocalInput(shiftDayKey(day, 1) + "T06:00", zone)),
  };
}

export function historyIntervals(anchor: number, start: number) {
  const intervals: { start: number; end: number }[] = [];
  let end = anchor;
  for (const duration of windows) {
    const lower = Math.max(start, anchor - duration * minute);
    if (lower === end) break;
    intervals.push({ start: lower, end });
    if (lower === start) break;
    end = lower;
  }
  return intervals;
}

export function historyDuration(elapsed: number) {
  if (!elapsed) return "0 min";
  if (elapsed < minute) return "<1 min";
  const minutes = Math.floor(elapsed / minute);
  const hours = Math.floor(minutes / 60);
  return [hours && hours + " h", minutes % 60 && (minutes % 60) + " min"]
    .filter(Boolean)
    .join(" ");
}

export function intervalNotices<T extends { createdAt: number }>(
  notices: readonly T[],
  ranges: ReturnType<typeof historyIntervals>,
  reset: number,
) {
  const groups = ranges.map(() => [] as T[]);
  let index = 0;
  // Store order is newest first. A record exactly on a shared edge belongs to the newer interval.
  for (const notice of notices) {
    if (notice.createdAt >= reset) continue;
    while (index < ranges.length && notice.createdAt < ranges[index].start)
      index++;
    if (index === ranges.length) break;
    groups[index].push(notice);
  }
  return groups;
}

/** The reveal cursor is a real interval index. Empty windows take neither a
 * button press nor a separator, even when several consecutive windows are empty. */
export function occupiedHistory(
  groups: readonly (readonly unknown[])[],
  depth: number,
) {
  const visible: number[] = [];
  let next: number | undefined;
  for (let i = 0; i < groups.length; i++) {
    if (!groups[i].length) continue;
    if (i >= depth) {
      next = i;
      break;
    }
    visible.push(i);
  }
  return { visible, next };
}
