"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { ChevronDown } from "lucide-react";
import {
  beginNotificationRecall,
  hasDismissedNotification,
  subscribeDismissedNotifications,
} from "./journal-toast";
import styles from "@/components/layout/page-topbar.module.css";

const deadZone = 7;

export function NotificationRecallTrigger() {
  const button = useRef<HTMLButtonElement>(null);
  const available = useSyncExternalStore(
    subscribeDismissedNotifications,
    hasDismissedNotification,
    () => false,
  );
  useEffect(() => {
    const node = button.current;
    if (!node) return;
    let drag: {
      id: number;
      x: number;
      y: number;
      stride: number;
      count: number;
      claimed: boolean;
      preview: ReturnType<typeof beginNotificationRecall>;
    } | null = null;
    const stop = () => {
      if (!drag) return;
      const { id, preview } = drag;
      drag = null;
      preview?.cancel();
      if (node.hasPointerCapture(id)) node.releasePointerCapture(id);
    };
    const start = (event: PointerEvent) => {
      if (
        drag ||
        !event.isPrimary ||
        event.button !== 0 ||
        !hasDismissedNotification()
      )
        return;
      const bottom = window.visualViewport
        ? window.visualViewport.offsetTop + window.visualViewport.height
        : innerHeight;
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        stride: Math.max(50, Math.min(108, (bottom - event.clientY - 16) / 2)),
        count: 0,
        claimed: false,
        preview: null,
      };
      node.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dy = event.clientY - drag.y;
      if (!drag.claimed) {
        const dx = Math.abs(event.clientX - drag.x);
        if (dy < -deadZone || dx > Math.max(deadZone, dy)) return stop();
        if (dy <= deadZone) return;
        drag.claimed = true;
      }
      while (drag.count < 2) {
        const travel = dy - drag.count * drag.stride - deadZone;
        if (travel <= 0) {
          drag.preview?.pull(0);
          break;
        }
        drag.preview ??= beginNotificationRecall();
        if (!drag.preview) break;
        const progress = Math.min(1, travel / (drag.stride - deadZone));
        drag.preview.pull(progress);
        if (progress < 1 || !drag.preview.launch()) break;
        drag.preview = null;
        drag.count++;
      }
    };
    const release = (event: PointerEvent) => {
      if (event.pointerId !== drag?.id) return;
      if (event.type === "pointerup") move(event);
      stop();
    };
    const hidden = () => {
      if (document.hidden) stop();
    };
    node.addEventListener("pointerdown", start);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", release);
    node.addEventListener("pointercancel", release);
    node.addEventListener("lostpointercapture", release);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      stop();
      node.removeEventListener("pointerdown", start);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", release);
      node.removeEventListener("pointercancel", release);
      node.removeEventListener("lostpointercapture", release);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  return (
    <button
      ref={button}
      type="button"
      className={styles.recall}
      data-available={available}
      aria-hidden={!available}
      tabIndex={available ? 0 : -1}
      aria-label="Recall the last dismissed notification"
      onClick={(event) => {
        if (event.detail === 0) beginNotificationRecall()?.launch();
      }}
    >
      <span className={styles.recallFocusLabel}>Recall notification</span>
      {available && (
        <span className={styles.recallHint} aria-hidden="true">
          <span className="motion-safe:animate-bounce">
            <ChevronDown size="1em" strokeWidth={3} />
            Pull for the last notification
          </span>
        </span>
      )}
    </button>
  );
}
