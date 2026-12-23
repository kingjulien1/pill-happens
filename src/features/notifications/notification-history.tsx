"use client";

import { Bell, History } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import {
  emptyRecentSnapshot,
  recentSnapshot,
  refreshRecent,
  subscribeRecent,
} from "./lib/recent-notifications";
import styles from "./notification-history.module.css";

export function NotificationHistory() {
  const notices = useSyncExternalStore(
    subscribeRecent,
    recentSnapshot,
    emptyRecentSnapshot,
  );
  useEffect(() => {
    refreshRecent();
    const onVisible = () => {
      if (!document.hidden) refreshRecent();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  return (
    <section className={styles.history} aria-label="Notification history">
      <header>
        <span>
          <History aria-hidden="true" /> Last 30 minutes
        </span>
        <small>
          {notices.length} {notices.length === 1 ? "notice" : "notices"}
        </small>
      </header>
      {notices.length ? (
        <ol>
          {notices.map((notice) => (
            <li key={notice.key}>
              <div>
                <strong>{notice.heading}</strong>
                {notice.message && notice.message !== notice.heading && (
                  <p>{notice.message}</p>
                )}
              </div>
              <time dateTime={new Date(notice.createdAt).toISOString()}>
                {new Date(notice.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.empty}>
          <Bell aria-hidden="true" /> No notifications in the last 30 minutes.
        </p>
      )}
    </section>
  );
}
