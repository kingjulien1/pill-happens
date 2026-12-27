import { DraftingCompass, TextCursorInput } from "lucide-react";
import type { ReviewOrigin } from "./lib/sleep-review-fields";
import styles from "./morning-sleep-fields.module.css";

const notes = {
  calculated: "Auto Filled / Derrived",
  partial: "Auto Filled / Derrived · Partial total",
  waiting: "Waiting for readings",
  missing: "Missing / Fill Manually",
  personal: "Missing / Fill Manually",
  entered: "Edited by you",
  kept: "Kept from your draft",
};

export function readingHighlight(origin?: ReviewOrigin) {
  if (origin === "missing" || origin === "personal") return "missing";
  if (origin === "calculated" || origin === "partial") return origin;
}

export function ReadingIcon({ origin }: { origin?: ReviewOrigin }) {
  const highlight = readingHighlight(origin);
  if (!highlight) return null;
  const Icon = highlight === "missing" ? TextCursorInput : DraftingCompass;
  return (
    <Icon
      className={styles.originIcon}
      data-ink={highlight}
      aria-hidden="true"
      strokeWidth={2 * (1 + 1 / 4.75)}
    />
  );
}

export function ReadingNote({
  origin,
  id,
}: {
  origin?: ReviewOrigin;
  id: string;
}) {
  if (!origin || origin === "read") return null;
  return (
    <small
      className={styles.originNote}
      id={id}
      data-ink={readingHighlight(origin)}
    >
      {notes[origin]}
    </small>
  );
}
