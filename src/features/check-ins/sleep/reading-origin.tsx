import { CloudBackup, CloudCheck, CloudCog } from "lucide-react";
import type { ReviewOrigin } from "./lib/sleep-review-fields";
import styles from "./morning-sleep-fields.module.css";

const notes = {
  read: "Auto filled from report",
  calculated: "Auto filled / Derived",
  partial: "Auto filled / Derived · Partial total",
  waiting: "Waiting for readings",
  missing: "Missing / Fill Manually",
  personal: "Missing / Fill Manually",
  entered: "Edited by you",
  kept: "Kept from your draft",
};

export function readingHighlight(origin?: ReviewOrigin) {
  if (origin === "missing" || origin === "personal" || origin === "entered" || origin === "kept")
    return "missing";
  if (origin === "read") return "read";
  if (origin === "calculated" || origin === "partial") return origin;
}

export function ReadingNote({
  origin,
  id,
}: {
  origin?: ReviewOrigin;
  id: string;
}) {
  if (!origin) return null;
  const highlight = readingHighlight(origin);
  const Icon = highlight === "missing" ? CloudBackup : highlight === "read" ? CloudCheck : CloudCog;
  return (
    <small className={styles.originNote} id={id} data-ink={highlight}>
      {highlight && <Icon aria-hidden strokeWidth={2.4 * (1 + 1 / 4.5)} />}
      {notes[origin]}
    </small>
  );
}
