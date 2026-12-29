"use client";

import { useMemo, useRef, useState } from "react";
import { NotebookFeed } from "./notebook-feed";
import { useJournal } from "@/providers/journal-provider";
import { ReflectionReaderDialog } from "./reflection-reader-dialog";
import { dailyJournalPages } from "./lib/daily-journal";
import { dayKey } from "@/lib/domain";
import { JournalCheckIn } from "./journal-check-in";
import { LibrarySummary } from "@/components/layout/library-summary";
import {
  savedJournalWriting,
  JOURNAL_LIBRARY_MIN_WORDS,
} from "./lib/journal-library";
import styles from "./journal-library-page.module.css";

/** A reading collection of saved pages; unfinished writing stays in its check-in. */
export function JournalLibraryPage({remoteHeadlines = false}: {remoteHeadlines?: boolean}) {
  const { data, now, notificationScope } = useJournal();
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);
  const [checkInDay, setCheckInDay] = useState<string | null>(null);
  const [directWriterOpen, setDirectWriterOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const checkInOpener = useRef<HTMLButtonElement | null>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const library = useRef<HTMLElement>(null);
  const entries = useMemo(
    () => savedJournalWriting(data?.dailyCheckIns),
    [data?.dailyCheckIns],
  );
  const today = data && now ? dayKey(now, data.settings.timezone) : undefined;
  const dialogDay = checkInDay ?? today;
  const summary = useMemo(
    () =>
      entries.reduce(
        (sum, entry) => {
          if (entry.words > JOURNAL_LIBRARY_MIN_WORDS) {
            sum.pages++;
            sum.words += entry.words;
          }
          return sum;
        },
        { pages: 0, words: 0 },
      ),
    [entries],
  );
  function openDay(day: string, opener: HTMLButtonElement, read: boolean) {
    if (read) {
      returnFocus.current = opener;
      setSelectedDay(day);
      setReaderOpen(true);
    } else {
      checkInOpener.current = opener;
      setCheckInDay(day);
      setDirectWriterOpen(true);
    }
  }
  // Keep the open page in reach even if an edit takes it below the library’s word limit.
  const selectedPage = useMemo(
    () =>
      selectedDay
        ? dailyJournalPages(data?.dailyCheckIns).get(selectedDay)
        : undefined,
    [data?.dailyCheckIns, selectedDay],
  );
  if (!data) return null;
  return (
    <section
      ref={library}
      tabIndex={-1}
      aria-label="Journal library"
      className={styles.library}
      data-journal-library
    >
      <LibrarySummary
        title="Saved pages"
        value={summary.pages}
        detail="Words on saved pages"
        detailValue={summary.words.toLocaleString("en")}
      />
      {dialogDay && (
        <JournalCheckIn
          key={dialogDay}
          data={data}
          day={dialogDay}
          libraryDialog={{
            open: checkInOpen,
            directWriterActive: checkInDay !== null,
            directWriterOpen,
            writerOpener: checkInOpener,
            closeWriter: () => setDirectWriterOpen(false),
            writerClosed: () => setCheckInDay(null),
            onOpenChange: (next) => {
              if (next) checkInOpener.current = null;
              setCheckInOpen(next);
            },
            onClosed: () => setCheckInDay(null),
            returnFocus: () =>
              checkInOpener.current?.isConnected
                ? checkInOpener.current
                : checkInOpener.current
                  ? library.current
                  : null,
          }}
        />
      )}
      {today && (
        <NotebookFeed key={notificationScope} remoteHeadlines={remoteHeadlines}
          pages={entries}
          events={data.events}
          zone={data.settings.timezone}
          today={today}
          onDay={openDay}
        />
      )}
      {selectedDay && (
        <ReflectionReaderDialog
          key={selectedDay}
          open={readerOpen}
          onOpenChange={setReaderOpen}
          value={selectedPage?.note ?? ""}
          day={selectedDay}
          data={data}
          returnFocus={() =>
            returnFocus.current?.isConnected
              ? returnFocus.current
              : library.current
          }
        />
      )}
    </section>
  );
}
