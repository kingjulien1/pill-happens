"use client";

import { PageEmptyState, PageHeading } from "@/components/page-heading";
import { useMemo, useRef, useState } from "react";
import { ArrowDown, BookOpenText, Search, X } from "lucide-react";
import { useJournal } from "@/components/journal-provider";
import { JournalPreviewCard } from "@/components/journal-preview-card";
import { ReflectionReaderDialog } from "@/components/reflection-reader-dialog";
import { dailyJournalPages } from "@/lib/daily-journal";
import { dayKey, formatDay } from "@/lib/domain";
import { createJournalPreviewReferenceExtractor } from "@/lib/journal-preview-references";
import { journalLibraryEntries } from "@/lib/journal-library";
import styles from "./journal-library-page.module.css";
import { Button } from "@/components/ui/button";

const PAGE_SIZE = 20;

/** A reading collection of saved pages; unfinished writing stays in its check-in. */
export function JournalLibraryPage() {
  const { data, now } = useJournal();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const library = useRef<HTMLElement>(null);
  const entries = useMemo(
    () => journalLibraryEntries(data?.dailyCheckIns),
    [data?.dailyCheckIns],
  );
  const search = query.trim().toLocaleLowerCase("en");
  const filtered = useMemo(
    () =>
      search
        ? entries.filter((entry) =>
            `${entry.title}\n${entry.value}\n${formatDay(entry.day, { year: "numeric" })}`
              .toLocaleLowerCase("en")
              .includes(search),
          )
        : entries,
    [entries, search],
  );
  const today = data && now ? dayKey(now, data.settings.timezone) : undefined;
  const extractReferences = useMemo(
    () => createJournalPreviewReferenceExtractor(data, today),
    [data, today],
  );
  const visibleEntries = useMemo(
    () =>
      filtered.slice(0, limit).map((entry) => ({
        entry,
        references: extractReferences(entry.value, entry.day),
      })),
    [filtered, limit, extractReferences],
  );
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
      <PageHeading
        title="Journal"
        context="A little room for words"
        icon={<BookOpenText strokeWidth={2} />}
        actions={
          <span
            className={styles.total}
            data-journal-entry-count={entries.length}
          >
            <strong>{entries.length.toLocaleString("en")}</strong>
            <span>{entries.length === 1 ? "page" : "pages"}</span>
          </span>
        }
      >
        The thoughts that wanted a little more room. Your longer writing,
        gathered into pages to read, return to and make your own.
      </PageHeading>

      {entries.length > 0 && (
        <div className={styles.searchRow} role="search">
          <Search aria-hidden="true" strokeWidth={1.8} />
          <input
            type="search"
            value={query}
            aria-label="Search journal pages"
            placeholder="Find a thought, a word, a day…"
            onChange={(event) => {
              setQuery(event.target.value);
              setLimit(PAGE_SIZE);
            }}
          />
          {query && (
            <Button
              variant="ghost"
              size="icon"
              type="button"
              onClick={() => {
                setQuery("");
                setLimit(PAGE_SIZE);
              }}
              aria-label="Clear journal search"
              title="Clear search"
            >
              <X aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      <p className={styles.collectionLabel} aria-live="polite">
        {search
          ? `${filtered.length.toLocaleString("en")} ${filtered.length === 1 ? "page matches" : "pages match"}`
          : "Saved words, ready to revisit"}
      </p>

      {filtered.length ? (
        <div className={styles.entries} data-journal-entries>
          {visibleEntries.map(({ entry, references }) => (
            <JournalPreviewCard
              key={entry.id}
              entry={entry}
              references={references}
              data={data}
              readerOpen={readerOpen}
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
          title={
            search
              ? "No page found that thought"
              : "A page will find its way here"
          }
        >
          {search
            ? "Try another word, a date or a shorter phrase. Your saved pages are still right here."
            : "Once you save more than 100 words on a day’s page in Journal Check-In, you can read it here."}
        </PageEmptyState>
      )}

      {filtered.length > limit && (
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
