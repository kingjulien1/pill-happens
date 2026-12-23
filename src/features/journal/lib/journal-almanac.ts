import { formatDay, isValidDayKey } from "@/lib/domain";
import {
  JOURNAL_LIBRARY_MIN_WORDS,
  type JournalLibraryEntry,
} from "./journal-library";

export function adjacentMonth(month: string, offset: number) {
  const date = new Date(month + "-01T12:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + offset);
  const day = date.toISOString().slice(0, 10);
  return isValidDayKey(day) ? day.slice(0, 7) : month;
}

/** Tracking days are calendar keys. UTC arithmetic keeps the calendar aligned across DST. */
export function journalMonth(
  month: string,
  writing: readonly JournalLibraryEntry[],
) {
  const first = new Date(month + "-01T12:00:00Z");
  const last = new Date(first);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  const byDay = new Map(
    writing.filter((e) => e.day.startsWith(month)).map((e) => [e.day, e]),
  );
  let words = 0,
    longestRun = 0,
    run = 0;
  const days = Array.from({ length: last.getUTCDate() }, (_, index) => {
    const day = month + "-" + String(index + 1).padStart(2, "0");
    const entry = byDay.get(day);
    words += entry?.words ?? 0;
    run = entry ? run + 1 : 0;
    longestRun = Math.max(longestRun, run);
    return { day, entry };
  });
  return {
    days,
    offset: (first.getUTCDay() + 6) % 7,
    words,
    writingDays: byDay.size,
    longestRun,
  };
}

export type ArchiveKind = "all" | "pages" | "notes";
export type ArchiveSort = "newest" | "oldest" | "longest";

/** Search titles, complete saved text and human-readable dates without changing source order. */
export function findJournalWriting(
  writing: readonly JournalLibraryEntry[],
  query: string,
  kind: ArchiveKind,
  sort: ArchiveSort,
  month?: string,
) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = writing.filter((entry) => {
    if (month && !entry.day.startsWith(month)) return false;
    const isPage = entry.words > JOURNAL_LIBRARY_MIN_WORDS;
    if ((kind === "pages" && !isPage) || (kind === "notes" && isPage))
      return false;
    if (!terms.length) return true;
    const text = [
      entry.day,
      formatDay(entry.day, { year: "numeric" }),
      entry.title,
      entry.value,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  if (sort === "oldest") matches.reverse();
  if (sort === "longest")
    matches.sort((a, b) => b.words - a.words || b.day.localeCompare(a.day));
  return matches;
}
