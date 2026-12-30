import {
  ChevronDown,
  CirclePause,
  CloudCheck,
  CloudDownload,
  Layers,
  LockKeyhole,
  LockKeyholeOpen,
} from "lucide-react";
import { useId, type ReactNode, type RefObject } from "react";
import { formatDay, toLocalInput } from "@/lib/domain";
import type { shelfCoverage } from "../lib/intake-shelf-coverage";
import styles from "./intake-draft-picker.module.css";

function quantity(value: number, singular: string, plural = singular + "s") {
  return (
    <>
      <b>{value}</b> {value === 1 ? singular : plural}
    </>
  );
}

/** Native disclosure shared by the new-intake, edit and timing-rule shelves.
 * The left summary yields space first. Opening exposes the full coverage line to touch
 * users too. Callers own their actions and may restore focus or open a matching row.
 */
export function IntakeShelf({
  kind,
  count,
  syncedCount,
  coverage,
  detail,
  children,
  rootRef,
  triggerRef,
  onOpenChange,
  matching,
  panelId,
}: {
  kind: "drafts" | "locks";
  count: number;
  syncedCount: number;
  coverage: ReturnType<typeof shelfCoverage>;
  detail?: ReactNode;
  children: ReactNode;
  rootRef?: RefObject<HTMLDetailsElement | null>;
  triggerRef?: RefObject<HTMLElement | null>;
  onOpenChange?: (open: boolean) => void;
  matching?: boolean;
  panelId?: string;
}) {
  const generatedId = useId();
  const id = panelId ?? generatedId;
  const drafts = kind === "drafts";
  const label = drafts ? "Saved Drafts" : "Active Locks";
  const Icon = drafts ? Layers : count ? LockKeyhole : LockKeyholeOpen;
  const summary = (
    <>
      {quantity(count, drafts ? "draft" : "lock")}
      {drafts ? " of " : " active of "}
      {quantity(coverage.medications, "medication")},{" "}
      {quantity(coverage.categories, "category", "categories")},{" "}
      {quantity(coverage.types, "type")}
    </>
  );
  return (
    <details
      ref={rootRef}
      className={styles.shelf}
      data-inactive={!count || undefined}
      data-intake-active-locks={drafts ? undefined : count}
      data-matching-lock={matching || undefined}
      onToggle={
        onOpenChange &&
        ((event) => {
          if (event.target === event.currentTarget)
            onOpenChange(event.currentTarget.open);
        })
      }
    >
      <summary
        ref={triggerRef}
        aria-controls={id}
        className={styles.toggle}
        data-draft-picker-trigger={drafts || undefined}
      >
        <span className={styles.emblem}>
          <Icon aria-hidden />
        </span>
        <span className={styles.faceCopy}>
          <span className={styles.faceTitle}>
            <strong>{label}</strong>
            <span className={styles.separator} aria-hidden>
              ·
            </span>
            <span className={styles.faceCount}>
              <CloudDownload aria-hidden /><b>{count}</b> {drafts ? "saved" : "active"}
            </span>
            <span className={styles.separator} aria-hidden>·</span>
            <span className={styles.faceCount}>
              <CloudCheck aria-hidden /><b>{syncedCount}</b> synced
            </span>
          </span>
          <span className={styles.faceDetail}>
            {!count && <span className={styles.inactive}><CirclePause aria-hidden /> Inactive · </span>}
            <span className={styles.subject}>{summary}</span>
            {detail && (
              <>
                <span className={styles.separator} aria-hidden>
                  ·
                </span>
                {detail}
              </>
            )}
          </span>
        </span>
        <span className={styles.emblem}>
          <ChevronDown className={styles.chevron} aria-hidden />
        </span>
      </summary>
      <div id={id} className={styles.panel}>
        <p className={styles.fullCoverage}>{summary}</p>
        {children}
      </div>
    </details>
  );
}

/** Qualify a clock time with a date whenever it falls outside the current journal-local date. */
export function shelfTimestamp(instant: number, timezone: string, now: number) {
  const local = toLocalInput(new Date(instant), timezone);
  const day = local.slice(0, 10);
  const time = local.slice(11);
  const today = toLocalInput(new Date(now), timezone).slice(0, 10);
  if (day === today) return time;
  return (
    formatDay(day, {
      weekday: undefined,
      day: "numeric",
      month: "short",
      year: day.slice(0, 4) !== today.slice(0, 4) ? "numeric" : undefined,
    }) +
    " · " +
    time
  );
}
