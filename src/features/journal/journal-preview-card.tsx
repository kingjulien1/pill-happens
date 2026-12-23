import type { MouseEvent } from "react";
import { BookOpen } from "lucide-react";
import { formatDay, toLocalInput } from "@/lib/domain";
import {
  JOURNAL_LIBRARY_MIN_WORDS,
  type JournalLibraryEntry,
} from "./lib/journal-library";
import styles from "./journal-preview-card.module.css";

/** Keep words private in the index until the reader explicitly enables excerpts. */
export function JournalPreviewCard({
  entry,
  timezone,
  excerpts,
  onCheckIn,
  onRead,
}: {
  entry: JournalLibraryEntry;
  timezone: string;
  excerpts: boolean;
  onCheckIn: (event: MouseEvent<HTMLButtonElement>) => void;
  onRead: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const fullDate = formatDay(entry.day, { year: "numeric" });
  const updatedAt = entry.checkIn.updatedAt;
  const edited = Number.isFinite(Date.parse(updatedAt))
    ? toLocalInput(updatedAt, timezone)
    : null;
  const label = formatDay(entry.day, {
    weekday: "short",
    month: "short",
    year: "numeric",
  });
  return (
    <article
      className={styles.card}
      data-card-entry
      data-journal-entry={entry.id}
    >
      <button
        className={styles.face}
        type="button"
        aria-haspopup="dialog"
        aria-label={`Open Journal Check-In for ${fullDate}`}
        onClick={onCheckIn}
      >
        <time className={styles.date} dateTime={entry.day} aria-hidden="true">
          <small>
            {formatDay(entry.day, {
              weekday: undefined,
              day: undefined,
              month: "short",
            })}
          </small>
          <b>{Number(entry.day.slice(-2))}</b>
        </time>
        <span className={styles.details}>
          <strong>{excerpts ? entry.title : label}</strong>
          <span className={styles.meta}>
            {entry.words <= JOURNAL_LIBRARY_MIN_WORDS ? "Short note" : "Page"} ·{" "}
            {entry.words.toLocaleString("en")}{" "}
            {entry.words === 1 ? "word" : "words"} · {entry.readingMinutes} min
            read
          </span>
          {excerpts && <span className={styles.excerpt}>{entry.excerpt}</span>}
        </span>
      </button>
      <div className={styles.actions}>
        {edited && (
          <time
            dateTime={updatedAt}
            title={`Edited ${edited.replace("T", " ")}`}
          >
            Edited {edited.slice(11)}
          </time>
        )}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`Read journal for ${fullDate}`}
          title="Open reader"
          data-journal-read
          onClick={onRead}
        >
          <BookOpen size={17} />
        </button>
      </div>
    </article>
  );
}
