"use client";

import { useRef, useState } from "react";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { NotificationHistory } from "./notification-history";
import { refreshRecent } from "./lib/recent-notifications";
import styles from "@/components/layout/page-topbar.module.css";

export function NotificationRecallTrigger() {
  const [open, setOpen] = useState(false);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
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
        aria-label="Show notifications from the last 30 minutes"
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
          description="The last 30 minutes, newest first."
          showFooterNavigation={false}
        >
          <div data-recent-notifications><NotificationHistory /></div>
        </ResponsiveModal>
      )}
    </>
  );
}
