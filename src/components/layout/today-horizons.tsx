"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { StaticSkyFallback } from "./static-sky-fallback";
import { useReducedMotion } from "@/hooks/use-media-query";
import { INTAKE_DOCK_RESIZE_EVENT } from "@/features/intakes/use-intake-dock";
import { CelestialArt, NightSky } from "./celestial-art";
import { HANDOFF_EVENT, takeHandoff } from "./horizon-handoff";
import {
  BODY_SIZE,
  orbitPose,
  type OrbitPose,
  type BodyKind,
  type OrbitBounds,
} from "./horizon-motion";
import type { OrbitClock } from "./horizon-choreography";
import styles from "./today-horizons.module.css";

const CelestialBody = lazy(() => import("./horizon-body"));

function HorizonBand({ kind }: { kind: BodyKind }) {
  const band = useRef<HTMLDivElement>(null);
  const actor = useRef<HTMLDivElement>(null);
  const bounds = useRef<OrbitBounds>({ width: 0, x: 0, diameter: 0 });
  const origin = useRef<OrbitPose | undefined>(undefined);
  const [continuing, setContinuing] = useState(false);
  const arrived = useCallback(() => setContinuing(false), []);
  const clock = useRef<OrbitClock>({ elapsed: 0, turn: 0 });
  const bindPaint = useCallback((paint: NonNullable<OrbitClock["paint"]>) => {
    const time = clock.current;
    time.paint = paint;
    paint(time.elapsed, time.turn);
    return () => {
      delete time.paint;
    };
  }, []);
  const reduced = useReducedMotion();
  const [playback, setPlayback] = useState({ active: false, started: false });

  useLayoutEffect(() => {
    const el = band.current!;
    const page = document.querySelector<HTMLElement>("[data-today-layout]");
    if (!page) return;
    const sun = kind === "sun";
    let maxScroll = 0,
      offset = 0,
      target = 0,
      previous = 0,
      frame = 0,
      layoutFrame = 0;
    const scrollOffset = () => {
      // Anchor at the top for sunrise and at the bottom for moonrise. Limit the
      // excursion so even a very long day eventually scrolls both scenes away.
      const distance = window.scrollY - (sun ? 0 : maxScroll);
      const limit = window.innerHeight * 0.42;
      return reduced
        ? 0
        : Math.max(-limit, Math.min(limit, distance * (1 - 1 / 2.25)));
    };
    const settle = (now: number) => {
      frame = 0;
      const dt = Math.min(64, now - previous);
      previous = now;
      offset += (target - offset) * (1 - Math.exp(-dt / 65));
      if (Math.abs(target - offset) < 0.15) offset = target;
      el.style.transform = `translate3d(0,${offset.toFixed(2)}px,0)`;
      if (offset !== target) frame = requestAnimationFrame(settle);
    };
    const scroll = () => {
      target = scrollOffset();
      if (!frame && offset !== target) {
        previous = performance.now();
        frame = requestAnimationFrame(settle);
      }
    };
    function measure() {
      layoutFrame = 0;
      const root = document.documentElement;
      const w = root.clientWidth;
      const width = page!.getBoundingClientRect();
      const midpoint = width.left + width.width / 2;
      const oldInset =
        w <= 390
          ? 0.18 * w
          : Math.max(Math.min(128, Math.max(105.6, w / 4)), w / 2 - 208);
      const x = sun
        ? Math.min(width.right - 19, (w - oldInset) * (1 + 1 / 8.25))
        : Math.min(midpoint - 12, oldInset * (1 + 1 / 6));
      const goal = page!.querySelector('[data-check-in-trigger="goal"]');
      const journal = page!.querySelector('[data-check-in-trigger="journal"]');
      const marker = page!.querySelector(
        `[data-day-time-marker="${sun ? "start" : "end"}"]`,
      );
      const separator = document.querySelector("[data-page-topbar-separator]");
      const dock = document.querySelector(
        "[data-page-action-dock] [data-intake-launch]",
      );
      const intake = dock ?? page!.querySelector("[data-intake-launch]");
      const sy = window.scrollY;
      maxScroll = Math.max(0, root.scrollHeight - root.clientHeight);
      const start = (sun ? separator : journal)?.getBoundingClientRect().bottom;
      const end = (sun ? goal : intake)?.getBoundingClientRect().top;
      const a = start === undefined ? undefined : start + sy;
      // The launcher enters 28px below its layout box. Anchor to its permanent
      // edge even if the first measurement lands halfway through that animation.
      const movingPart =
        !sun && intake?.closest('[data-intake-entry-part="button"]');
      const transform = movingPart && getComputedStyle(movingPart).transform;
      const entranceY =
        transform && transform !== "none"
          ? new DOMMatrixReadOnly(transform).m42
          : 0;
      const b =
        end === undefined
          ? undefined
          : end - entranceY + (!sun && dock ? maxScroll : sy);
      const markerRect = marker?.getBoundingClientRect();
      const fallback = markerRect
        ? markerRect.top + sy + markerRect.height / 2
        : sun
          ? 130
          : root.scrollHeight - 80;
      const paired = a !== undefined && b !== undefined && b > a;
      const y = paired ? (a + b) / 2 : fallback;
      const preferredSize = Math.min(85, Math.max(58, w * 0.1393));
      const diameter = paired
        ? Math.min(preferredSize, Math.max(26, b - a - 10))
        : preferredSize;
      target = offset = scrollOffset();
      const seed = origin.current;
      bounds.current = {
        width: w,
        x,
        diameter,
        start: seed && {
          x: seed.x - x,
          y: seed.y - y - offset,
          scale: seed.scale,
        },
      };
      el.style.setProperty("--rest-scale", String(diameter / BODY_SIZE));
      if (reduced) {
        actor.current?.style.removeProperty("transform");
        actor.current?.style.removeProperty("--sunrise-tint");
        actor.current?.style.removeProperty("--wake-x");
        actor.current?.style.removeProperty("--wake-y");
      } else if (!clock.current.elapsed && actor.current) {
        const pose = orbitPose(kind, 0, bounds.current);
        actor.current.style.transform = `translate3d(${pose.x}px,${pose.y}px,0) scale(${pose.scale})`;
      }
      el.style.setProperty("--orbit-x", x + "px");
      el.style.setProperty("--diameter", diameter + "px");
      el.style.top = y + "px";
      el.style.transform = `translate3d(0,${offset}px,0)`;
    }
    const schedule = () => {
      if (!layoutFrame) layoutFrame = requestAnimationFrame(measure);
    };
    function receive() {
      if (reduced) {
        // The media-query hook also starts conservatively during hydration.
        if (matchMedia("(prefers-reduced-motion: reduce)").matches)
          takeHandoff(kind);
        return;
      }
      const pose = takeHandoff(kind);
      if (!pose) return;
      origin.current = { ...pose, y: pose.y + window.scrollY };
      clock.current.elapsed = 0;
      clock.current.turn = 0;
      measure();
      setContinuing(true);
    }
    measure();
    receive();
    window.addEventListener(HANDOFF_EVENT, receive);
    const observer = new ResizeObserver(schedule);
    observer.observe(page);
    observer.observe(document.body);
    for (const selector of [
      "[data-page-topbar]",
      '[data-check-in-trigger="journal"]',
      '[data-check-in-trigger="goal"]',
    ]) {
      const node = document.querySelector(selector);
      if (node) observer.observe(node);
    }
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener(INTAKE_DOCK_RESIZE_EVENT, schedule);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(layoutFrame);
      window.removeEventListener(HANDOFF_EVENT, receive);
      observer.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", schedule);
      window.removeEventListener(INTAKE_DOCK_RESIZE_EVENT, schedule);
    };
  }, [kind, reduced]);

  useEffect(() => {
    const root = document.documentElement;
    let visible = false;
    const sync = () => {
      const active =
        (visible || continuing) &&
        !reduced &&
        !document.hidden &&
        !root.hasAttribute("data-refresh-intro") &&
        !root.hasAttribute("data-zoomed") &&
        !root.hasAttribute("data-base-ui-scroll-locked") &&
        !document.querySelector(
          '[data-dialog-surface][data-open], [aria-modal="true"]:not([hidden]), dialog:modal',
        );
      setPlayback((prev) =>
        prev.active === active
          ? prev
          : { active, started: prev.started || active },
      );
    };
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    visibility.observe(band.current!);
    const attrs = new MutationObserver(sync);
    attrs.observe(root, {
      attributes: true,
      attributeFilter: [
        "data-refresh-intro",
        "data-zoomed",
        "data-base-ui-scroll-locked",
      ],
    });
    attrs.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-scroll-locked", "style"],
      childList: true,
    });
    const dialogs = new MutationObserver(sync);
    dialogs.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-open", "open"],
    });
    document.addEventListener("focusin", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      visibility.disconnect();
      attrs.disconnect();
      dialogs.disconnect();
      document.removeEventListener("focusin", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [reduced, continuing]);
  const { active, started } = playback;
  useEffect(() => {
    if (!active || reduced) return;
    let cancelled = false;
    let stop: (() => void) | undefined;
    void import("./horizon-choreography")
      .then(({ playOrbit }) => {
        if (!cancelled && actor.current)
          stop = playOrbit(kind, actor.current, bounds, clock.current, arrived);
      })
      .catch(() => {
        if (!cancelled) actor.current?.style.removeProperty("transform");
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [active, kind, reduced, arrived]);
  return (
    <div
      ref={band}
      className={styles.band}
      data-sky={kind}
      data-active={active || undefined}
    >
      {kind === "moon" && <NightSky />}
      <div ref={actor} className={styles.actor} data-horizon-actor={kind}>
        <CelestialArt kind={kind}>
          {started && !reduced && (
            <StaticSkyFallback>
              <Suspense fallback={null}>
                <CelestialBody
                  kind={kind}
                  actor={actor}
                  bindPaint={bindPaint}
                />
              </Suspense>
            </StaticSkyFallback>
          )}
        </CelestialArt>
      </div>
    </div>
  );
}

export default function TodayHorizons() {
  return createPortal(
    <div
      className={styles.edges}
      aria-hidden="true"
      data-today-horizons=""
      data-drawn=""
    >
      <HorizonBand kind="sun" />
      <HorizonBand kind="moon" />
    </div>,
    document.body,
  );
}
