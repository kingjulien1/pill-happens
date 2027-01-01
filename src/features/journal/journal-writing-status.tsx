import type { ReflectionSaveControls, ReflectionSaveStatus } from "./lib/reflection-save";
import styles from "./journal-check-in.module.css";

const labels: Record<ReflectionSaveStatus, string> = {
  saved: "Up to date",
  pending: "Changes waiting to sync",
  saving: "Saving your writing…",
  offline: "Offline",
  error: "Save needs attention",
  conflict: "Page changed elsewhere",
  cooldown: "Waiting to retry",
  review: "Review your draft",
};

/** Give the editor’s live save state and its last confirmation distinct meanings. */
export function JournalWritingStatus({ id, controls, synced, timezone }: {
  id: string;
  controls: ReflectionSaveControls;
  synced: boolean;
  timezone: string;
}) {
  const { status, lastSavedAt } = controls;
  const empty = status === "saved" && !synced;
  const saved = lastSavedAt ? new Date(lastSavedAt) : null;
  const timestamp = saved && Number.isFinite(saved.getTime())
    ? saved.toLocaleString("en-GB", { timeZone: timezone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;
  if (empty && !timestamp) return <span id={id} className="sr-only">Ready to write</span>;
  return (
    <div id={id} role="status" aria-atomic="true" className={styles.writingStatus}>
      <strong>{empty ? "Ready to write" : labels[status]}</strong>
      {!synced && <span>{empty ? "Start with a line. It will save to this day’s page." : controls.message}</span>}
      {timestamp && <span>Last saved in your journal · <time dateTime={lastSavedAt}>{timestamp}</time></span>}
    </div>
  );
}
