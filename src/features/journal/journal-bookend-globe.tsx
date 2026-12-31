"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { StaticSkyFallback } from "@/components/layout/static-sky-fallback";
import type { BodyKind } from "@/components/layout/horizon-motion";
import type { OrbitClock } from "@/components/layout/horizon-choreography";
import { useReducedMotion } from "@/hooks/use-media-query";
import s from "./journal-bookend.module.css";

const Body = lazy(() => import("@/components/layout/horizon-body"));

/** Closed panels use a still rendered from the same sphere and shader as Today.
 * Mount the live mesh only for an open, visible panel. Its turn settles after
 * three seconds and the demand-rendered canvas can then remain idle. */
export function BookendGlobe({
  kind,
  expanded,
}: {
  kind: BodyKind;
  expanded: boolean;
}) {
  const actor = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = actor.current;
    if (!expanded || reduced || !element) return;
    let intersecting = false;
    const sync = () => setVisible(intersecting && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting;
      sync();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [expanded, reduced]);
  const bindPaint = useCallback((paint: NonNullable<OrbitClock["paint"]>) => {
    const start = performance.now();
    let frame = 0,
      last = -100;
    const turn = (now: number) => {
      const time = Math.min(1, (now - start) / 3000);
      if (now - last >= 50 || time === 1) {
        paint(1.75 + time * 0.9, 1 - (1 - time) ** 3 * 0.53);
        last = now;
      }
      if (time < 1) frame = requestAnimationFrame(turn);
    };
    frame = requestAnimationFrame(turn);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div ref={actor} className={s.globe}>
      {expanded && visible && !reduced && (
        <StaticSkyFallback>
          <Suspense fallback={null}>
            <Body actor={actor} kind={kind} bindPaint={bindPaint} />
          </Suspense>
        </StaticSkyFallback>
      )}
    </div>
  );
}
