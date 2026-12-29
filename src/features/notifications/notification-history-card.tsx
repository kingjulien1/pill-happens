"use client";
import { memo, useId, useState } from "react";
import { ChevronDown, ArrowUpRight, Target } from "lucide-react";
import { toLocalInput } from "@/lib/domain";
import { receiptGoalHref } from "@/features/goals/lib/receipt-goal-check-in";
import {
  NotificationArt,
  NotificationHeading,
  notificationLock,
} from "./notification-face";
import { NotificationChangePreview } from "./notification-change-preview";
import { NOTIFICATION_STATUS_REGISTRY } from "./notification-status-badge";
import { intervalText } from "@/features/timing-rules/timing-rules";
import type { NoticeLock } from "./notification-lock-meta";
import type { JournalNotificationDetails } from "./journal-notification";
import { historyIntakeDose } from "./lib/intake-notification-text";
import type { RecentNotice } from "./lib/recent-notifications";
import styles from "./notification-history.module.css";

/** Show the recorded interval even when the receipt is opened days later. Older
 * notices without a dose timestamp can describe only the lock remaining at issue. */
function HistoryLockStamp({
  lock,
  from,
  full = false,
}: {
  lock: NoticeLock;
  from: number;
  full?: boolean;
}) {
  const end = new Date(lock.lockedUntil);
  const minutes = Math.ceil((lock.lockedUntil - from) / 60_000);
  const prefix =
    minutes > 0 ? "locked " + intervalText(minutes) + " until" : "cleared at";
  const clock = toLocalInput(end, lock.timeZone).slice(11);
  return (
    <span
      className={full ? styles.fullLock : styles.pastLock}
      title={lock.label + " · " + prefix + " " + clock}
    >
      {full && <b>{lock.label} · </b>}
      <span>{prefix}</span> <time dateTime={end.toISOString()}>{clock}</time>
    </span>
  );
}

/** Inline, read-only snapshot. This component never mounts the Sonner host, a clock, or an executable action. */
export const HistoryCard = memo(function HistoryCard({
  notice,
  zone,
}: {
  notice: RecentNotice;
  zone: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const kind = notice.kind ?? "info";
  const details = notice.details as JournalNotificationDetails | undefined;
  const after = details?.preview?.after;
  const intake = after?.kind === "intake" ? after : undefined;
  const lock = notificationLock(intake, details?.lock);
  const goal = details?.goalCheckIn;
  const links = details?.links?.filter(
    (link) => link.label.trim().toLowerCase() !== "view entry",
  );
  const lockStart = intake?.lockedUntil
    ? Date.parse(intake.takenAt)
    : notice.createdAt;
  const dose =
    (kind === "success" || !notice.kind) && notice.variant !== "unchanged"
      ? historyIntakeDose(notice.heading, notice.message, intake)
      : undefined;
  const status = notice.kind
    ? NOTIFICATION_STATUS_REGISTRY[
        notice.variant === "unchanged" ? "unchanged" : kind
      ].label
    : "Notice";
  const title = (
    <NotificationHeading
      kind={kind}
      variant={notice.variant}
      heading={notice.heading}
      intake={intake}
      updated={!!details?.preview?.before}
    />
  );
  const date = new Date(notice.createdAt);
  return (
    <article
      className={`journal-notification ${styles.receipt}`}
      data-kind={kind}
      data-phase="history"
      data-expanded={expanded}
      data-intake-created={
        (intake && kind === "success" && !details?.preview?.before) || undefined
      }
      aria-labelledby={id + "-title"}
    >
      <div className="notice-content">
        <button
          type="button"
          className={styles.receiptToggle}
          aria-expanded={expanded}
          aria-controls={id + "-details"}
          onClick={() => setExpanded((open) => !open)}
        >
          <NotificationArt
            kind={kind}
            variant={notice.variant}
            intake={intake}
            badge={false}
          />
          <span className={styles.copy}>
            <span className={styles.headline} id={id + "-title"}>
              <span className="sr-only">{status} · </span>
              <time dateTime={date.toISOString()}>
                {toLocalInput(date, zone).slice(11)}
              </time>
              <i aria-hidden="true" />
              <strong className={styles.clip}>{title}</strong>
            </span>
            <span className={styles.detailRow}>
              {dose ? (
                <span className={styles.dose}>
                  {dose.calculation && (
                    <>
                      <span className={styles.clip}>{dose.calculation}</span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <b>{dose.amount}</b>
                </span>
              ) : (
                <span className={styles.clip}>{notice.message}</span>
              )}
              {lock && <HistoryLockStamp lock={lock} from={lockStart} />}
            </span>
          </span>
          <i className="notice-tile notice-icon" aria-hidden="true">
            <ChevronDown size={18} />
          </i>
        </button>
        <div
          id={id + "-details"}
          hidden={!expanded}
          className={styles.receiptBody}
        >
          {expanded && (
            <>
              <div className={styles.fullSummary}>
                <strong>{notice.heading}</strong>
                <p>{notice.message}</p>
                {lock && <HistoryLockStamp lock={lock} from={lockStart} full />}
              </div>
              {details?.preview && (
                <NotificationChangePreview
                  preview={details.preview}
                  groupReview={!!goal && goal.scope !== "medication"}
                />
              )}
              {details?.paragraphs?.map((text, i) => (
                <p key={i}>{text}</p>
              ))}
              {!!details?.facts?.length && (
                <dl className="notice-facts">
                  {details.facts.map(({ label, value }, i) => (
                    <div key={i}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {goal && (
                <a
                  className={styles.detailLink}
                  href={receiptGoalHref(goal.day, goal)}
                >
                  <Target size={16} />
                  Open Goal Check-In · {goal.label}
                </a>
              )}
              {links?.map((link) => (
                <a
                  key={link.href + link.label}
                  className={styles.detailLink}
                  href={link.href}
                >
                  {link.label}
                  <ArrowUpRight size={14} />
                </a>
              ))}
              {details?.footer && (
                <p className="notice-foot-copy">{details.footer}</p>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
});
