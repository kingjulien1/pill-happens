"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
  eveningMoonMotion,
  getEveningStarDuration,
  getEveningStarSize,
} from "./lib/evening-moon-motion";
import { lunarSparkPath, lunarStarPath } from "@/components/icons/lunar-star-paths";
import styles from "./evening-moon.module.css";

const STAR_POSITIONS = [
  { x: -6, y: 2 },
  { x: 15, y: -8 },
  { x: 36, y: 1 },
  { x: 40, y: 17 },
  { x: 34, y: 35 },
  { x: 8, y: 39 },
  { x: -9, y: 25 },
  { x: -10, y: 11 },
] as const;
const STAR_COLORS = [
  ["var(--entry-color)", "var(--check-in-glyph)"],
  ["var(--check-in-outer-color)", "var(--check-in-rim-glint)"],
  ["var(--check-in-glyph)", "var(--entry-color)"],
] as const;

type EveningStar = {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  duration: number;
  size: number;
  angle: number;
  turn: number;
  colors: (typeof STAR_COLORS)[number];
  bright: boolean;
};

export function EveningMoon({
  ambientReady = true,
  entryReady = true,
}: {
  ambientReady?: boolean;
  entryReady?: boolean;
}) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const faceRef = useRef<HTMLSpanElement>(null);
  const silverId = useId();
  const motion = useRef<Animation[]>([]);
  const nextStarId = useRef(0);
  const [loopReady, setLoopReady] = useState(false);
  const [view, setView] = useState({
    active: false,
    stars: [] as EveningStar[],
  });

  // Native timelines survive activity-gate changes; only unmount cancels them.
  useEffect(() => {
    const face = faceRef.current;
    if (!face?.animate) return;
    const { arrival, libration } = eveningMoonMotion;
    const animations = [
      face.animate(arrival.frames, {
        id: "evening-moon-arrival",
        duration: arrival.duration,
        easing: "cubic-bezier(0.22, 0.62, 0.32, 1)",
        fill: "both",
      }),
      face.animate(libration.frames, {
        id: "evening-moon-libration",
        delay: arrival.duration,
        duration: libration.duration,
        iterations: Infinity,
        easing: "linear",
        fill: "none",
      }),
    ];
    const entry = animations[0];
    const entered = () => setLoopReady(true);
    entry.addEventListener("finish", entered);
    for (const animation of animations) {
      animation.pause();
      animation.currentTime = 0;
    }
    motion.current = animations;
    return () => {
      motion.current = [];
      entry.removeEventListener("finish", entered);
      for (const animation of animations) animation.cancel();
    };
  }, []);

  useEffect(() => {
    for (const animation of motion.current) {
      // Resuming the loop after a pause must not replay the entrance.
      if (animation.playState === "finished") continue;
      if (view.active) animation.play();
      else animation.pause();
    }
  }, [view.active]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const stage = root.closest<HTMLElement>("[data-check-in-artwork]") ?? root;
    const card = root.closest<HTMLElement>(
      "[data-card-entry], [data-card-entry-state]",
    );
    const readiness = root.closest<HTMLElement>("[data-page-entry-ready]");
    const refreshContent = root.closest<HTMLElement>(
      "[data-page-refresh-content]",
    );
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timers = new Set<number>();
    const live = new Map<number, EveningStar>();
    let visible = !("IntersectionObserver" in window);
    let active: boolean | null = null;
    let moving: boolean | null = null;
    let disposed = false;
    let syncFrame: number | null = null;
    let lastSlot = -1;

    function later(callback: () => void, delay: number) {
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        if (!disposed) callback();
      }, delay);
      timers.add(timer);
    }

    function clearStars() {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
      live.clear();
    }

    function spawnStar() {
      if (!active || live.size >= 2) return;
      const slots = STAR_POSITIONS.map((_, index) => index).filter((index) => {
        if (index === lastSlot) return false;
        const point = STAR_POSITIONS[index];
        return !Array.from(live.values()).some(
          (star) => Math.hypot(star.x - point.x, star.y - point.y) < 18,
        );
      });
      if (!slots.length) return;
      const slot = slots[Math.floor(Math.random() * slots.length)];
      const point = STAR_POSITIONS[slot];
      const star: EveningStar = {
        id: nextStarId.current++,
        x: point.x + (Math.random() - 0.5) * 1.4,
        y: point.y + (Math.random() - 0.5) * 1.4,
        dx: (Math.random() - 0.5) * 2.4,
        dy: -0.8 - Math.random() * 1.8,
        duration: getEveningStarDuration(Math.random()),
        size: getEveningStarSize(Math.random()),
        angle: (Math.random() - 0.5) * 24,
        turn: (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 16),
        colors: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
        bright: nextStarId.current % 5 !== 0,
      };
      lastSlot = slot;
      live.set(star.id, star);
      setView((current) => ({ ...current, stars: [...current.stars, star] }));
      later(() => {
        live.delete(star.id);
        setView((current) => ({
          ...current,
          stars: current.stars.filter((item) => item.id !== star.id),
        }));
      }, star.duration);
    }

    function queueStar(first = false) {
      later(
        () => {
          if (!active) return;
          spawnStar();
          queueStar();
        },
        first ? 900 + Math.random() * 700 : 1500 + Math.random() * 1300,
      );
    }

    function syncActivity() {
      if (disposed) return;
      const nextMoving =
        entryReady &&
        !document.hidden &&
        !reducedMotion.matches &&
        visible &&
        card?.dataset.cardEntryState !== "pending" &&
        getComputedStyle(stage).getPropertyValue("--art-play").trim() !==
          "paused";
      if (nextMoving !== moving) {
        moving = nextMoving;
        setView((current) => ({ ...current, active: nextMoving }));
      }
      const nextActive = nextMoving && ambientReady && loopReady;
      if (nextActive === active) return;
      active = nextActive;
      clearStars();
      setView((current) => ({ ...current, stars: [] }));
      if (nextActive) queueStar(true);
    }

    function queueSync() {
      if (disposed || syncFrame !== null) return;
      syncFrame = window.requestAnimationFrame(() => {
        syncFrame = null;
        syncActivity();
      });
    }

    const intersection =
      "IntersectionObserver" in window
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            syncActivity();
          })
        : null;
    intersection?.observe(root);
    const mutations = new MutationObserver(queueSync);
    const watched = new Set(
      [
        document.documentElement,
        document.body,
        stage,
        card,
        readiness,
        refreshContent,
      ].filter((element): element is HTMLElement => element !== null),
    );
    watched.forEach((element) =>
      mutations.observe(element, {
        attributes: true,
        attributeFilter: [
          "class",
          "style",
          "data-card-entry-state",
          "data-page-refresh-active",
          "data-page-entry-ready",
        ],
      }),
    );
    document.addEventListener("visibilitychange", syncActivity);
    reducedMotion.addEventListener("change", syncActivity);
    queueSync();

    return () => {
      disposed = true;
      clearStars();
      if (syncFrame !== null) window.cancelAnimationFrame(syncFrame);
      intersection?.disconnect();
      mutations.disconnect();
      document.removeEventListener("visibilitychange", syncActivity);
      reducedMotion.removeEventListener("change", syncActivity);
    };
  }, [ambientReady, entryReady, loopReady]);

  return (
    <span
      ref={rootRef}
      className={styles.root}
      data-evening-moon
      data-lunar-active={view.active}
      data-lunar-ambient-ready={ambientReady}
      data-lunar-entry-ready={entryReady}
      data-lunar-phase={loopReady ? "libration" : "arrival"}
      data-lunar-star-count={view.stars.length}
      style={
        {
          "--moon-period": `${eveningMoonMotion.libration.duration}ms`,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <span ref={faceRef} className={styles.face}>
        <svg className={styles.moon} viewBox="0 0 24 24" data-evening-crescent>
          <defs>
            <linearGradient id={silverId} x1="25%" y1="0%" x2="70%" y2="100%">
              <stop stopColor="var(--check-in-rim-glint)" />
              <stop offset=".43" stopColor="var(--check-in-glyph)" />
              <stop offset="1" stopColor="#abb7eb" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${silverId})`}
            d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401Z"
          />
          <path
            className={styles.limb}
            pathLength="100"
            d="M4.6 12.3a7.5 7.5 0 0 0 13.4 4.65"
          />
        </svg>
      </span>
      <span className={styles.sky}>
        {view.stars.map((star) => (
          <span
            key={star.id}
            className={styles.star}
            data-lunar-star={star.id}
            data-bright={star.bright}
            data-lifetime={Math.round(star.duration)}
            style={
              {
                left: `${star.x}px`,
                top: `${star.y}px`,
                "--star-duration": `${star.duration}ms`,
                "--star-size": `${star.size}px`,
                "--star-dx": `${star.dx}px`,
                "--star-dy": `${star.dy}px`,
                "--star-angle": `${star.angle}deg`,
                "--star-turn": `${star.turn}deg`,
                "--star-from": star.colors[0],
                "--star-to": star.colors[1],
              } as CSSProperties
            }
          >
            <svg
              className={styles.starGlyph}
              viewBox="-4 -4 8 8"
              fill="currentColor"
            >
              <circle className={styles.aureole} r="3.2" />
              <path className={styles.starCore} d={lunarStarPath} />
              <path
                className={styles.rays}
                d="M0-5v-2M0 5v2M-5 0h-2M5 0h2M3.6-3.6l1.1-1.1M-3.6 3.6l-1.1 1.1M3.6 3.6l1.1 1.1M-3.6-3.6l-1.1-1.1"
              />
              <circle className={styles.burstRing} r="2.7" />
              <path className={styles.burstSpecks} d={lunarSparkPath} />
            </svg>
          </span>
        ))}
      </span>
      <svg
        className={styles.stillStars}
        viewBox="0 0 30 30"
        fill="currentColor"
      >
        <path d="m23 3 .5 1.5L25 5l-1.5.5L23 7l-.5-1.5L21 5l1.5-.5Z" />
        <path d="m29 20 .4 1.1 1.1.4-1.1.4L29 23l-.4-1.1-1.1-.4 1.1-.4Z" />
      </svg>
    </span>
  );
}
