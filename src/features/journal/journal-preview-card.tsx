"use client";

import type { CSSProperties, MouseEvent } from "react";
import { BookOpen } from "lucide-react";
import { JournalPreviewArtwork } from "./journal-preview-artwork";
import { formatDay, toLocalInput } from "@/lib/domain";
import type { JournalLibraryEntry } from "./lib/journal-library";
import styles from "./journal-preview-card.module.css";

const ACCENTS = [
  "#f472b6",
  "#a78bfa",
  "#818cf8",
  "#fb923c",
  "#e879f9",
  "#22d3ee",
] as const;

/** The page identity gives quiet variety without hydration or edit-time randomness. */
function pagePaint(id: string) {
  let hash = 2166136261;
  for (const character of id)
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  const accent = ACCENTS[(hash >>> 0) % ACCENTS.length];
  const sample = () => {
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    return hash / 2 ** 32;
  };
  // Give each highlight its own horizontal band and keep positions stable across visits.
  const position = (band: number) =>
    `${Math.round(4 + band * 32 + sample() * 26)}% ${Math.round(sample() * 100)}%`;
  return {
    "--journal-accent": accent,
    "--shine-left": position(0),
    "--shine-middle": position(1),
    "--shine-right": position(2),
  } as CSSProperties;
}

/** Metadata-only preview: written titles and excerpts belong exclusively in the reader. */
export function JournalPreviewCard({
  entry,
  timezone,
  onCheckIn,
  onRead,
}: {
  entry: JournalLibraryEntry;
  timezone: string;
  onCheckIn: (event: MouseEvent<HTMLButtonElement>) => void;
  onRead: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const updatedAt = entry.checkIn.updatedAt;
  const edited = Number.isFinite(Date.parse(updatedAt))
    ? toLocalInput(updatedAt, timezone).slice(11)
    : null;
  const fullDate = formatDay(entry.day, { year: "numeric" });
  return (
    <article
      className={styles.card}
      style={pagePaint(entry.id)}
      data-card-entry
      data-journal-entry={entry.id}
    >
      <span className={styles.darkJournalLayer} aria-hidden="true" />
      <span className={styles.highlights} aria-hidden="true" />
      <button
        className={styles.face}
        type="button"
        aria-haspopup="dialog"
        aria-label={`Open Journal Check-In for ${fullDate}`}
        onClick={onCheckIn}
      >
        <JournalPreviewArtwork />
        <span className={styles.details}>
          <span className={styles.row}>
            <strong>
              <time dateTime={entry.day} title={fullDate}>
                {formatDay(entry.day, { weekday: "short", month: "short" })}
              </time>
            </strong>
            {edited && (
              <>
                <span aria-hidden="true">·</span>
                <span className={styles.label}>
                  Edited{" "}
                  <time className={styles.clock} dateTime={updatedAt}>
                    {edited}
                  </time>
                </span>
              </>
            )}
          </span>
          <span className={styles.row}>
            <span>
              <strong>{entry.words.toLocaleString("en")}</strong>{" "}
              <span className={styles.label}>Words</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong>{entry.readingMinutes} min</strong>{" "}
              <span className={styles.label}>read</span>
            </span>
          </span>
        </span>
      </button>
      <button
        className={styles.read}
        type="button"
        aria-haspopup="dialog"
        aria-label={`Read journal for ${fullDate}`}
        title="Open reader"
        data-journal-read
        onClick={onRead}
      >
        <BookOpen aria-hidden="true" size={18} />
      </button>
    </article>
  );
}
