"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import {
  emptyRecentSnapshot,
  recentSnapshot,
  refreshRecent,
  subscribeRecent,
} from "./lib/recent-notifications";
import styles from "@/components/layout/page-topbar.module.css";

export function NotificationRecallTrigger() {
  const [open, setOpen] = useState(false);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const notices = useSyncExternalStore(
    subscribeRecent,
    recentSnapshot,
    emptyRecentSnapshot,
  );
  const showHistory = () => {
    refreshRecent();
    setOpen(true);
  };
  return (
    <>
      <button
        type="button"
        className={styles.recall}
        data-available="true"
        aria-label="Show notifications from the last ten minutes"
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          start.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const point = start.current;
          if (!point || event.pointerId !== point.id) return;
          const dy = event.clientY - point.y;
          if (dy < -8 || Math.abs(event.clientX - point.x) > Math.max(12, dy))
            start.current = null;
          else if (dy >= 48) {
            start.current = null;
            showHistory();
          }
        }}
        onLostPointerCapture={() => {
          start.current = null;
        }}
        onClick={(event) => {
          if (event.detail === 0) showHistory();
        }}
      >
        <span className={styles.recallFocusLabel}>Recent notifications</span>
      </button>
      {open && (
        <ResponsiveModal
          open={open}
          onOpenChange={setOpen}
          title="Recent notifications"
          description="The last ten minutes, newest first."
          showFooterNavigation={false}
        >
          <div data-recent-notifications>
            {notices.length ? (
              <ol className="grid gap-3">
                {notices.map((notice) => (
                  <li
                    key={notice.key}
                    className="rounded-xl border border-border bg-muted/25 p-3"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <strong className="text-sm">{notice.heading}</strong>
                      <time
                        className="text-xs tabular-nums text-muted-foreground"
                        dateTime={new Date(notice.createdAt).toISOString()}
                      >
                        {new Date(notice.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                    </div>
                    {notice.message && notice.message !== notice.heading && (
                      <p className="mt-1 text-xs">{notice.message}</p>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">
                No notifications in the last ten minutes.
              </p>
            )}
          </div>
        </ResponsiveModal>
      )}
    </>
  );
}
