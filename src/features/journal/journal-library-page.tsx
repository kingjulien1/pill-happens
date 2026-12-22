"use client";

import { PageEmptyState } from "@/components/layout/page-heading";
import { useMemo, useRef, useState } from "react";
import { ArrowDown, BookOpenText } from "lucide-react";
import { useJournal } from "@/providers/journal-provider";
import { JournalPreviewCard } from "./journal-preview-card";
import { ReflectionReaderDialog } from "./reflection-reader-dialog";
import { dailyJournalPages } from "./lib/daily-journal";
import { dayKey } from "@/lib/domain";
import { JournalCheckIn } from "./journal-check-in";
import { CollectionHeading, LibrarySummary } from "@/components/layout/library-summary";
import { journalLibraryEntries } from "./lib/journal-library";
import styles from "./journal-library-page.module.css";
import { Button } from "@/components/ui/button";

const PAGE_SIZE = 20;

/** A reading collection of saved pages; unfinished writing stays in its check-in. */
export function JournalLibraryPage() {
  const { data, now } = useJournal();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);
  const [checkInDay, setCheckInDay] = useState<string | null>(null);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const checkInOpener = useRef<HTMLButtonElement | null>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const library = useRef<HTMLElement>(null);
  const entries = useMemo(
    () => journalLibraryEntries(data?.dailyCheckIns),
    [data?.dailyCheckIns],
  );
  const today = data && now ? dayKey(now, data.settings.timezone) : undefined;
  const dialogDay = checkInDay ?? today;
  const visibleEntries = entries.slice(0, limit);
  // Keep the open page in reach even if an edit takes it below the library’s word limit.
  const selectedPage = useMemo(
    () => selectedDay ? dailyJournalPages(data?.dailyCheckIns).get(selectedDay) : undefined,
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
      <LibrarySummary title="Saved pages" value={entries.length} detail="Words in this collection"
        detailValue={entries.reduce((sum, entry) => sum + entry.words, 0).toLocaleString("en")} />
      {dialogDay && <JournalCheckIn key={dialogDay} data={data} day={dialogDay} libraryDialog={{
        open: checkInOpen,
        onOpenChange: next => {
          if (next) checkInOpener.current = null;
          setCheckInOpen(next);
        },
        onClosed: () => setCheckInDay(null),
        returnFocus: () => checkInOpener.current?.isConnected ? checkInOpener.current : checkInOpener.current ? library.current : null,
      }} />}
      <CollectionHeading title="Journal entries" detail={entries.length ? `${entries.reduce((sum, entry) => sum + entry.readingMinutes, 0)} min to read all` : "Newest first"} />
      {entries.length ? (
        <div className={styles.entries} data-journal-entries>
          {visibleEntries.map((entry) => (
            <JournalPreviewCard
              key={entry.id}
              entry={entry}
              timezone={data.settings.timezone}
              onCheckIn={event => {
                checkInOpener.current = event.currentTarget;
                setCheckInDay(entry.day);
                setCheckInOpen(true);
              }}
              onRead={(event) => {
                returnFocus.current = event.currentTarget;
                setSelectedDay(entry.day);
                setReaderOpen(true);
              }}
            />
          ))}
        </div>
      ) : (
        <PageEmptyState
          data-journal-empty
          icon={<BookOpenText strokeWidth={1.75} />}
          title="Your journal pages"
        >
          Days with more than 100 saved words appear here.
        </PageEmptyState>
      )}

      {entries.length > limit && (
        <Button
          variant="default"
          size="sm"
          type="button"
          className={`${styles.loadMore} h-auto`}
          onClick={() => setLimit((previous) => previous + PAGE_SIZE)}
          data-journal-load-more
        >
          <ArrowDown aria-hidden="true" size={15} /> More pages
        </Button>
      )}
      {entries.length > 0 && (
        <p className={styles.footnote}>
          Saved writing with more than 100 words appears here. Shorter notes and
          unfinished drafts stay with their daily check-in.
        </p>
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
            returnFocus.current?.isConnected ? returnFocus.current : library.current
          }
        />
      )}
    </section>
  );
}
