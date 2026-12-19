"use client";

import type { CSSProperties, MouseEvent } from "react";
import { MedicationCardBase } from "@/features/medications/cards/medication-card-base";
import { JournalPreviewArtwork } from "./journal-preview-artwork";
import { formatDay, toLocalInput } from "@/lib/domain";
import type { JournalLibraryEntry } from "./lib/journal-library";
import styles from "./journal-preview-card.module.css";

const PALETTES = [
  { name: "rose", accent: "#f472b6", complement: "#c4b5fd" },
  { name: "lilac", accent: "#a78bfa", complement: "#f9a8d4" },
  { name: "iris", accent: "#818cf8", complement: "#7dd3fc" },
  { name: "apricot", accent: "#fb923c", complement: "#fda4af" },
  { name: "orchid", accent: "#e879f9", complement: "#a5b4fc" },
  { name: "aqua", accent: "#22d3ee", complement: "#c4b5fd" },
] as const;

/** The page identity gives quiet variety without hydration or edit-time randomness. */
function pagePalette(id: string) {
  let hash = 2166136261;
  for (const character of id)
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return PALETTES[(hash >>> 0) % PALETTES.length];
}

/** Metadata-only preview: written titles and excerpts belong exclusively in the reader. */
export function JournalPreviewCard({
  entry,
  timezone,
  readerOpen,
  onRead,
}: {
  entry: JournalLibraryEntry;
  timezone: string;
  readerOpen: boolean;
  onRead: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const palette = pagePalette(entry.id);
  const updatedAt = entry.checkIn.updatedAt;
  const edited = Number.isFinite(Date.parse(updatedAt)) ? toLocalInput(updatedAt, timezone).slice(11) : null;
  const fullDate = formatDay(entry.day, { year: "numeric" });
  return (
    <MedicationCardBase
      color="lilac"
      className={styles.card}
      leadingArtwork={<JournalPreviewArtwork paused={readerOpen} />}
      background={<span className={styles.background} aria-hidden="true" />}
      style={
        {
          "--journal-accent": palette.accent,
          "--journal-complement": palette.complement,
          "--entry-color": palette.accent,
        } as CSSProperties
      }
      data-card-entry
      data-journal-entry={entry.id}
      data-journal-palette={palette.name}
      data-journal-entry-words={entry.words}
      data-journal-read
      aria-label={`Read journal for ${fullDate}, ${entry.words.toLocaleString("en")} words, ${entry.readingMinutes} minute read`}
      aria-haspopup="dialog"
      onClick={onRead}
    >
      <div className={styles.details}>
        <div className={styles.heading}>
          <time dateTime={entry.day} title={fullDate}>
            {formatDay(entry.day, { weekday: "short", month: "short" })}
          </time>
          <span className={styles.open}>{entry.words.toLocaleString("en")} words</span>
        </div>
        <div className={styles.metadata}>
          <span>{edited ? <>Edited <time dateTime={updatedAt}>{edited}</time></> : "Saved page"}</span>
          <span>{entry.readingMinutes} min read</span>
        </div>
      </div>
    </MedicationCardBase>
  );
}
