"use client";
import { memo, useId, useState } from "react";
import { ChevronDown, ArrowUpRight, Target, LockKeyhole } from "lucide-react";
import { toLocalInput } from "@/lib/domain";
import { receiptGoalHref } from "@/features/goals/lib/receipt-goal-check-in";
import { NotificationFaceCopy, notificationLock } from "./notification-face";
import { NotificationChangePreview } from "./notification-change-preview";
import { NOTIFICATION_STATUS_REGISTRY } from "./notification-status-badge";
import type { JournalNotificationDetails } from "./journal-notification";
import type { RecentNotice } from "./lib/recent-notifications";
import styles from "./notification-history.module.css";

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
  const status =
    NOTIFICATION_STATUS_REGISTRY[
      notice.variant === "unchanged" ? "unchanged" : kind
    ];
  const details = notice.details as JournalNotificationDetails | undefined;
  const after = details?.preview?.after;
  const intake = after?.kind === "intake" ? after : undefined;
  const lock = notificationLock(intake, details?.lock);
  const goal = details?.goalCheckIn;
  const links = details?.links?.filter(
    (link) => link.label.trim().toLowerCase() !== "view entry",
  );
  const expandable = Boolean(
    details?.preview ||
    details?.paragraphs?.length ||
    details?.facts?.length ||
    goal ||
    links?.length ||
    details?.footer,
  );
  const Face = expandable ? "button" : "div";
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
      <div className="notice-meta">
        <div className="notice-stamps">
          <time className="notice-stamp" dateTime={date.toISOString()}>
            {toLocalInput(date, zone).slice(11)}
          </time>
          {lock && (
            <span
              className={styles.pastLock}
              title={
                lock.label +
                " lock was set until " +
                toLocalInput(new Date(lock.lockedUntil), lock.timeZone)
              }
            >
              <LockKeyhole size={12} aria-hidden="true" />
              <span>
                Was set until{" "}
                <time dateTime={new Date(lock.lockedUntil).toISOString()}>
                  {toLocalInput(
                    new Date(lock.lockedUntil),
                    lock.timeZone,
                  ).slice(11)}
                </time>
              </span>
            </span>
          )}
        </div>
        <span className={styles.kind}>
          {notice.kind ? status.label : "Notice"}
        </span>
      </div>
      <div className="notice-rail" aria-hidden="true">
        <span />
      </div>
      <div className="notice-content">
        <div className="journal-notification-header">
          <Face
            className={styles.receiptToggle}
            {...(expandable
              ? {
                  type: "button" as const,
                  "aria-expanded": expanded,
                  "aria-controls": id + "-details",
                  onClick: () => setExpanded((open) => !open),
                }
              : {})}
          >
            <NotificationFaceCopy
              heading={notice.heading}
              message={notice.message}
              variant={notice.variant}
              kind={kind}
              headingId={id + "-title"}
              messageId={id + "-message"}
              intake={intake}
              updated={!!details?.preview?.before}
            />
            {expandable && (
              <i className="notice-tile notice-icon" aria-hidden="true">
                <ChevronDown size={18} />
              </i>
            )}
          </Face>
        </div>
        <div
          id={id + "-details"}
          hidden={!expanded}
          className={styles.receiptBody}
        >
          {expanded && (
            <>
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
