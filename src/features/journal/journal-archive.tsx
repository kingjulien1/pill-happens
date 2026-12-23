import { useMemo, useState } from "react";
import { Eye, EyeOff, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatDay } from "@/lib/domain";
import { JournalPreviewArtwork } from "./journal-preview-artwork";
import { JournalPreviewCard } from "./journal-preview-card";
import type { JournalLibraryEntry } from "./lib/journal-library";
import {
  findJournalWriting,
  type ArchiveKind,
  type ArchiveSort,
} from "./lib/journal-almanac";
import styles from "./journal-library-page.module.css";

const batchSize = 20;
export function JournalArchive({
  writing,
  month,
  timezone,
  onDay,
}: {
  writing: readonly JournalLibraryEntry[];
  month: string;
  timezone: string;
  onDay: (day: string, opener: HTMLButtonElement, saved: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<ArchiveKind>("all");
  const [sort, setSort] = useState<ArchiveSort>("newest");
  const [inMonth, setInMonth] = useState(false);
  const [excerpts, setExcerpts] = useState(false);
  const [limit, setLimit] = useState(batchSize);
  const activeMonth = inMonth ? month : undefined;
  const matches = useMemo(
    () => findJournalWriting(writing, query, kind, sort, activeMonth),
    [writing, query, kind, sort, activeMonth],
  );
  const filtered = Boolean(query || inMonth || kind !== "all");
  function reset() {
    setQuery("");
    setKind("all");
    setInMonth(false);
    setLimit(batchSize);
  }
  return (
    <section className={styles.archive} aria-labelledby="archive-title">
      <header className={styles.archiveHeader}>
        <h2 id="archive-title">
          <JournalPreviewArtwork /> Writing archive
        </h2>
        <button
          type="button"
          aria-pressed={excerpts}
          onClick={() => setExcerpts(!excerpts)}
          aria-label="Show excerpts"
        >
          {excerpts ? <Eye size={16} /> : <EyeOff size={16} />} Excerpts
        </button>
      </header>
      <div className={styles.search}>
        <Search aria-hidden="true" size={16} />
        <Input
          type="search"
          aria-label="Search journal writing"
          placeholder="Search words, titles or dates"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(batchSize);
          }}
        />
      </div>
      <div className={styles.filters}>
        <select
          aria-label="Entry type"
          value={kind}
          onChange={(event) => {
            setKind(event.target.value as ArchiveKind);
            setLimit(batchSize);
          }}
        >
          <option value="all">All writing</option>
          <option value="pages">Pages · over 100 words</option>
          <option value="notes">Short notes · up to 100 words</option>
        </select>
        <select
          aria-label="Date range"
          value={inMonth ? "month" : "all"}
          onChange={(event) => {
            setInMonth(event.target.value === "month");
            setLimit(batchSize);
          }}
        >
          <option value="all">All dates</option>
          {month && (
            <option value="month">
              {formatDay(month + "-01", {
                weekday: undefined,
                day: undefined,
                month: "short",
                year: "numeric",
              })}
            </option>
          )}
        </select>
        <select
          aria-label="Sort entries"
          value={sort}
          onChange={(event) => {
            setSort(event.target.value as ArchiveSort);
            setLimit(batchSize);
          }}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="longest">Most words</option>
        </select>
      </div>
      <div className={styles.result}>
        <span role="status">
          {matches.length} {matches.length === 1 ? "entry" : "entries"}
        </span>
        {filtered && (
          <button type="button" onClick={reset}>
            Clear filters
          </button>
        )}
      </div>
      <div data-journal-entries>
        {matches.slice(0, limit).map((entry) => (
          <JournalPreviewCard
            key={entry.id}
            entry={entry}
            timezone={timezone}
            excerpts={excerpts}
            onCheckIn={(event) => onDay(entry.day, event.currentTarget, false)}
            onRead={(event) => onDay(entry.day, event.currentTarget, true)}
          />
        ))}
      </div>
      {!matches.length && (
        <p className={styles.empty} data-journal-empty>
          {writing.length
            ? "No entries match these filters."
            : "Your first saved words will appear here. Choose a day above to start writing."}
        </p>
      )}
      {limit < matches.length && (
        <button
          type="button"
          className={styles.more}
          data-journal-load-more
          onClick={() => setLimit(limit + batchSize)}
        >
          Show {Math.min(batchSize, matches.length - limit)} more
        </button>
      )}
    </section>
  );
}
