"use client";

import { useEffect, useRef } from "react";
import { INTAKE_DOCK_RESIZE_EVENT } from "@/features/intakes/use-intake-dock";

/** Let visible artwork advance its CSS timeline while its dialog is active. */
export function useVisibleMotion<T extends HTMLElement = HTMLDivElement>(
  enabled: boolean,
  viewport: "full" | "above-intake-dock" = "full",
) {
  const anchor = useRef<T>(null);
  useEffect(() => {
    const element = anchor.current;
    if (!element || !enabled) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = typeof IntersectionObserver !== "function";
    const sync = () => {
      element.dataset.active = String(
        visible &&
          !document.hidden &&
          !motion.matches &&
          !element.closest('[inert], [aria-hidden="true"], [data-closed]'),
      );
    };
    let intersection: IntersectionObserver | undefined;
    let bottomInset: number | undefined;
    const observeViewport = () => {
      if (typeof IntersectionObserver !== "function") return;
      const dockHeight =
        viewport === "above-intake-dock"
          ? parseFloat(
              document.documentElement.style.getPropertyValue(
                "--intake-dock-height",
              ),
            ) || 0
          : 0;
      if (dockHeight === bottomInset) return;
      bottomInset = dockHeight;
      intersection?.disconnect();
      intersection = new IntersectionObserver(
        ([entry], observer) => {
          if (observer !== intersection) return;
          visible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
          sync();
        },
        { rootMargin: `0px 0px -${dockHeight}px`, threshold: [0, 0.15] },
      );
      intersection.observe(element);
    };
    observeViewport();
    if (viewport === "above-intake-dock")
      window.addEventListener(INTAKE_DOCK_RESIZE_EVENT, observeViewport);
    const visibility = new MutationObserver(sync);
    for (
      let parent = element.parentElement;
      parent;
      parent = parent.parentElement
    ) {
      visibility.observe(parent, {
        attributes: true,
        attributeFilter: ["inert", "aria-hidden", "data-closed"],
      });
    }
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    if (!intersection) sync();
    return () => {
      element.dataset.active = "false";
      intersection?.disconnect();
      if (viewport === "above-intake-dock")
        window.removeEventListener(INTAKE_DOCK_RESIZE_EVENT, observeViewport);
      visibility.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
    };
  }, [enabled, viewport]);
  return anchor;
}
