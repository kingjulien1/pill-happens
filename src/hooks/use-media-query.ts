"use client";

import { useSyncExternalStore } from "react";

/**
 * Create a hook for a fixed media condition. Declare it at module scope so all
 * instances share one browser listener. The server fallback also supplies the
 * first hydration snapshot, before window.matchMedia is available.
 */
export function createMediaQueryHook(query: string, serverMatches = false) {
  let media: MediaQueryList | undefined;
  const listeners = new Set<() => void>();
  const list = () => (media ??= window.matchMedia(query));
  const read = () => list().matches;
  const server = () => serverMatches;
  const broadcast = () => {
    for (const listener of listeners) listener();
  };
  function subscribe(listener: () => void) {
    if (!listeners.size) list().addEventListener("change", broadcast);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (!listeners.size) list().removeEventListener("change", broadcast);
    };
  }
  return function useMediaQuery() {
    return useSyncExternalStore(subscribe, read, server);
  };
}

/** Suppress motion until the browser has reported the user's preference. */
export const useReducedMotion = createMediaQueryHook(
  "(prefers-reduced-motion: reduce)",
  true,
);
