"use client";

import { useLayoutEffect } from "react";

/** Pinching can multiply the backing stores for every nested glass surface on
 * iOS. Switch to the flat paint before the first magnified frame. */
export function ViewportEffects() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    let pinching = false;
    const sync = () => {
      const zoomed = pinching || (viewport?.scale ?? 1) > 1.01;
      if (root.hasAttribute("data-zoomed") === zoomed) return;
      root.toggleAttribute("data-zoomed", zoomed);
      if (zoomed && root.hasAttribute("data-refresh-intro")) {
        window.dispatchEvent(new Event("pill:intro-release"));
      }
    };
    const touch = (event: TouchEvent) => {
      pinching = event.touches.length > 1;
      sync();
    };
    const listeners = new AbortController();
    const options = { passive: true, capture: true, signal: listeners.signal };
    for (const type of ["touchstart", "touchend", "touchcancel"] as const)
      document.addEventListener(type, touch, options);
    viewport?.addEventListener("resize", sync, options);
    window.addEventListener("pageshow", sync, options);
    sync();
    return () => {
      listeners.abort();
      root.removeAttribute("data-zoomed");
    };
  }, []);
  return null;
}
