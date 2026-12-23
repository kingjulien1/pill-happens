"use client";

import { useCallback, useSyncExternalStore } from "react";

const emptyClock = () => 0;

/** Only ticking countdowns subscribe. The final tick lands on the exact clearance instant. */
export function useRuleClock(
  until: number,
  fallback: number,
  tick: 1000 | 60000 = 1000,
) {
  // Align each tick to the deadline, including its millisecond fraction.
  const offset = Number.isFinite(until) ? until % tick : 0;
  const subscribe = useCallback(
    (notify: () => void) => {
      let timer: ReturnType<typeof setTimeout>;
      function schedule() {
        const now = Date.now();
        const remaining = until - now;
        if (remaining > 0)
          timer = setTimeout(
            () => {
              notify();
              schedule();
            },
            Math.min(remaining, tick - ((now - offset) % tick)),
          );
      }
      schedule();
      return () => clearTimeout(timer);
    },
    [until, tick, offset],
  );
  const read = useCallback(() => {
    const current = Date.now();
    return current >= until ? until : current - ((current - offset) % tick);
  }, [until, tick, offset]);
  return Math.max(fallback, useSyncExternalStore(subscribe, read, emptyClock));
}

export function remainingText(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60].map((n) =>
    String(n).padStart(2, "0"),
  );
  if (seconds >= 3600) parts.unshift(String(Math.floor(seconds / 3600)));
  return parts.join(":");
}
