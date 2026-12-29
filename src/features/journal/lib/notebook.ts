import {
  dayKey,
  formatDay,
  isValidDayKey,
  shiftDayKey,
  toLocalInput,
} from "@/lib/domain";
import type { JournalEvent } from "@/features/events/event";
import type { JournalLibraryEntry } from "./journal-library";

export type Grouping = "week" | "month";
export type Moment = { day: string; instant: string; key: string } & (
  | { kind: "writing"; page: JournalLibraryEntry }
  | { kind: "event"; event: JournalEvent }
);
export function periodStart(day: string, by: Grouping) {
  if (by === "month") return day.slice(0, 7) + "-01";
  return shiftDayKey(day, -((new Date(day + "T12:00Z").getUTCDay() + 6) % 7));
}
export function eventTrackingDay(event: Pick<JournalEvent, "time" | "day">) {
  // A date-only note has no instant to shift. Its author's date remains authoritative.
  return event.time && event.time < "06:00"
    ? shiftDayKey(event.day, -1)
    : event.day;
}
export function notebookMoments(
  pages: JournalLibraryEntry[],
  events: readonly JournalEvent[],
  zone: string,
) {
  const moments: Moment[] = pages.map((page) => {
    const timestamp = page.checkIn.createdAt;
    const occurred =
      Number.isFinite(Date.parse(timestamp)) &&
      dayKey(timestamp, zone) === page.day;
    return {
      kind: "writing",
      key: "page-" + page.day,
      day: page.day,
      instant: occurred ? toLocalInput(timestamp, zone) : "",
      page,
    };
  });
  for (const event of events)
    if (isValidDayKey(event.day))
      moments.push({
        kind: "event",
        key: "event-" + event.id,
        day: eventTrackingDay(event),
        instant: event.time ? event.day + "T" + event.time : "",
        event,
      });
  return moments.sort(
    (a, b) =>
      b.day.localeCompare(a.day) ||
      b.instant.localeCompare(a.instant) ||
      a.key.localeCompare(b.key),
  );
}
export function groupMoments(moments: Moment[], by: Grouping) {
  const groups = new Map<string, Moment[]>();
  for (const moment of moments) {
    const key = periodStart(moment.day, by);
    let list = groups.get(key);
    if (!list) groups.set(key, (list = []));
    list.push(moment);
  }
  return [...groups];
}
export function periodLabel(start: string, by: Grouping) {
  if (by === "month")
    return formatDay(start, {
      weekday: undefined,
      day: undefined,
      month: "long",
      year: "numeric",
    });
  return weekRange.formatRange(
    new Date(start + "T12:00Z"),
    new Date(shiftDayKey(start, 6) + "T12:00Z"),
  );
}
const weekRange = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
