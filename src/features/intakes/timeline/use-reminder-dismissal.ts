"use client";
import { useCallback, useRef, useSyncExternalStore } from "react";

const changeEvent = "pill:intake-reminder-dismissed";

/** Remember the last dismissed tracking day per medication on this device.
 * Distinct keys let tabs dismiss different medications without lost updates.
 * Only opaque IDs and the tracking day are stored, and each new day reuses
 * the same slot. A blocked storage backend still permits dismissal this visit. */
export function useReminderDismissal(scope: string, id: string, day: string) {
  const key = `pill:reminder-dismissed:${encodeURIComponent(scope)}:${encodeURIComponent(id)}`;
  const temporary = useRef("");
  const subscribe = useCallback(
    (notify: () => void) => {
      function storage(e: StorageEvent) {
        if (e.key === null || e.key === key) notify();
      }
      function local(e: Event) {
        if ((e as CustomEvent<string>).detail === key) notify();
      }
      window.addEventListener("storage", storage);
      window.addEventListener(changeEvent, local);
      return () => {
        window.removeEventListener("storage", storage);
        window.removeEventListener(changeEvent, local);
      };
    },
    [key],
  );
  const read = useCallback(() => {
    if (temporary.current === key + day) return true;
    try {
      return localStorage.getItem(key) === day;
    } catch {
      return false;
    }
  }, [key, day]);
  const dismissed = useSyncExternalStore(subscribe, read, () => false);
  function dismiss() {
    try {
      localStorage.setItem(key, day);
    } catch {
      temporary.current = key + day;
    }
    window.dispatchEvent(new CustomEvent(changeEvent, { detail: key }));
  }
  return { dismissed, dismiss };
}
