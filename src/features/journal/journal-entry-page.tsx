"use client";

import { JournalBookend } from "./journal-bookend";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpenText,
  NotebookPen,
} from "lucide-react";
import { useJournalState } from "@/providers/journal-provider";
import { JournalCheckIn } from "./journal-check-in";
import { PageHeading, PageSurface } from "@/components/layout/page-heading";
import { ReflectionMarkdown } from "./reflection-markdown";
import {
  ReferenceBackLink,
  ReferenceEmpty,
} from "./journal-reference-detail-parts";
import { dailyJournalForDay } from "./lib/daily-journal";
import { formatDay } from "@/lib/domain";
import { reflectionStats } from "./lib/reflection-writing";
import styles from "./journal-reference-details.module.css";
import { Button } from "@/components/ui/button";
import { CompactDayGoals } from "@/features/goals/goal-progress";

/** Direct journal links have no collection word-count threshold. */
export function JournalEntryPage({ day }: { day: string }) {
  const { data } = useJournalState();
  if (!data) return null;
  const entry = dailyJournalForDay(data.dailyCheckIns, day);
  const note = entry?.note ?? "";
  const stats = reflectionStats(note);
  const changed =
    entry && Number.isFinite(Date.parse(entry.updatedAt))
      ? new Intl.DateTimeFormat("en", {
          timeZone: data.settings.timezone,
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        }).format(new Date(entry.updatedAt))
      : null;
  return (
    <div
      className={styles.page}
      data-journal-day-surface={day}
      data-journal-entry-page
      data-journal-entry-day={day}
    >
      <PageHeading
        title="Daily Journal"
        context={formatDay(day, { month: "short", year: "numeric" })}
        icon={<NotebookPen />}
      >
        Read this day’s saved page, or open Journal Check-In to pick up your draft.
      </PageHeading>
      <ReferenceBackLink href="/journal">Your journal</ReferenceBackLink>
      <JournalCheckIn key={day} data={data} day={day} />
      <JournalBookend day={day} period="morning" />
      {note.trim() ? (
        <>
          <div className={styles.readingMeta}>
            <span>
              <BookOpenText size={15} aria-hidden="true" />
              <strong>{stats.words.toLocaleString("en")}</strong>{" "}
              {stats.words === 1 ? "word" : "words"}
              <span aria-hidden="true">·</span>~{stats.readingMinutes} min read
            </span>
            <Button
              navigation
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href={`/history/${day}`} />}
              className={`${styles.periodLink} h-auto p-0`}
            >
              Daily log
              <ArrowUpRight size={13} aria-hidden="true" />
            </Button>
          </div>
          <PageSurface
            className={styles.reading}
            data-card-entry
            data-journal-reading-content
          >
            <ReflectionMarkdown value={note} day={day} />
          </PageSurface>
          <footer className={styles.readingFooter}>
            <p className={styles.footerStat}>
              {changed ? (
                <>
                  Updated <time dateTime={entry?.updatedAt}>{changed}</time>
                </>
              ) : (
                "Saved in your check-in"
              )}
            </p>
            <span>{stats.characters.toLocaleString("en")} characters</span>
          </footer>
        </>
      ) : (
        <ReferenceEmpty title="This page is still unwritten">
          {entry
            ? "Your check-in is saved, but no journal text has been added. A sentence is enough to start."
            : "There is no saved journal entry for this check-in yet. Open it whenever you want to leave a few words."}
        </ReferenceEmpty>
      )}
      <JournalBookend day={day} period="evening" />
      <CompactDayGoals data={data} day={day} title="Goals on this day" />
      <nav className={styles.readingFooter} aria-label="Related journal pages">
        <Button
          navigation
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href={`/history/${day}`} />}
          className={`${styles.periodLink} h-auto p-0`}
        >
          Back to this day
          <ArrowUpRight size={13} aria-hidden="true" />
        </Button>
      </nav>
    </div>
  );
}
