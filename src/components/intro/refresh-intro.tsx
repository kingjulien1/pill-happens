"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  BrandingOutlined,
  headerBrandIconProps,
} from "@/components/icons/branding-outlined";
import { JournalBackground } from "@/components/layout/journal-background";
import { CelestialArt } from "@/components/layout/celestial-art";
import { CORONA_LAG_SECONDS, paintCoronaWake } from "@/components/layout/horizon-motion";
import {
  clearHandoff,
  offerHandoff,
} from "@/components/layout/horizon-handoff";
import { DivingPool } from "./diving-pool";
import {
  actingAt,
  clamp,
  companionAt,
  diverAt,
  STORY_SECONDS,
} from "./tablet-flight";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";
import type { tabletRenderer } from "./tablet-model";
import type { tabletTimeline } from "./tablet-timeline";
import styles from "./refresh-intro.module.css";

export function RefreshIntro() {
  const panel = useRef<HTMLDialogElement>(null),
    dismiss = useRef(() => {});
  const pathname = usePathname();
  useEffect(() => {
    const dialog = panel.current!,
      root = document.documentElement;
    const stamp = root.getAttribute("data-refresh-intro");
    if (stamp === null) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const mounted = performance.now(),
      elapsed = Math.max(0, mounted - Number(stamp));
    const duration = Math.min(INTRO_DURATION_MS, 6500 - elapsed);
    if (
      !Number.isFinite(duration) ||
      duration < 1200 ||
      motion.matches ||
      document.hidden ||
      root.hasAttribute("data-zoomed")
    ) {
      root.removeAttribute("data-refresh-intro");
      return;
    }
    const tablet = dialog.querySelector<HTMLElement>("[data-diver]")!;
    const canvas = tablet.querySelector("canvas")!;
    const orbs = Array.from(
      dialog.querySelectorAll<HTMLElement>("[data-intro-orb]"),
    );
    const listeners = new AbortController(),
      options = { signal: listeners.signal };
    let frame = 0,
      timer = 0,
      ended = false,
      model: ReturnType<typeof tabletRenderer> | undefined;
    let score: ReturnType<typeof tabletTimeline> | undefined,
      lastPaint = -1;
    let width = innerWidth,
      height = innerHeight;
    function resize() {
      width = dialog.clientWidth;
      height = dialog.clientHeight;
    }
    function draw(t: number) {
      score?.seek(t);
      const pose = diverAt(t, width, height);
      tablet.style.transform = `translate3d(${pose.x}px,${pose.y}px,0) rotate(${pose.rotation}deg) scale(${pose.sx},${pose.sy})`;
      tablet.style.opacity = String(pose.opacity);
      const still = t < 0.68 ? "sleep" : t < 2.33 ? "awake" : "dive";
      if (tablet.dataset.pose !== still) tablet.dataset.pose = still;
      if (model && pose.opacity > 0 && t - lastPaint >= 1 / 30) {
        model.paint(actingAt(t));
        lastPaint = t;
      }
      for (const orb of orbs) {
        const p = companionAt(
          orb.dataset.sky === "sun" ? "sun" : "moon",
          t,
          width,
          height,
        );
        orb.style.transform = `translate3d(${p.x}px,${p.y}px,0) scale(${p.scale})`;
        if (orb.dataset.sky === "sun") {
          paintCoronaWake(orb, p, companionAt("sun", Math.max(0, t - CORONA_LAG_SECONDS), width, height));
        }
        orb.style.opacity = String(p.opacity);
        orb.style.zIndex = p.front ? "4" : "2";
      }
      const fade = clamp((STORY_SECONDS - t) / 0.52);
      dialog.style.setProperty("--veil", String(fade * fade * (3 - 2 * fade)));
      // Native fallback if the optional GSAP chunk is unavailable.
      dialog.style.setProperty(
        "--mouth-open",
        String(clamp((t - 2.46) / 0.55)),
      );
    }
    function cleanup() {
      ended = true;
      listeners.abort();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      score?.dispose();
      model?.dispose();
      dialog.close();
      dialog.removeAttribute("data-playing");
      tablet.removeAttribute("data-rendered");
    }
    function finish(complete = false) {
      if (ended) return;
      if (complete && pathname === "/" && !motion.matches && !document.hidden) {
        draw(STORY_SECONDS);
        offerHandoff(orbs);
      }
      root.removeAttribute("data-refresh-intro");
      cleanup();
    }
    function tick(now: number) {
      const p = clamp((now - mounted) / duration);
      if (p === 1) {
        finish(true);
        return;
      }
      draw(STORY_SECONDS * p);
      frame = requestAnimationFrame(tick);
    }
    dismiss.current = () => finish();
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    resize();
    dialog.setAttribute("data-playing", "");
    draw(0);
    window.dispatchEvent(new Event("pill:intro-mounted"));
    void import("./tablet-timeline")
      .then(({ tabletTimeline }) => {
        if (!ended) score = tabletTimeline(dialog);
      })
      .catch(() => {});
    void import("./tablet-model")
      .then(({ tabletRenderer }) => {
        if (ended || performance.now() - mounted > duration * 0.75) return;
        model = tabletRenderer(canvas);
        model.paint(
          actingAt(((performance.now() - mounted) / duration) * STORY_SECONDS),
        );
        tablet.setAttribute("data-rendered", "");
      })
      .catch(() => {});
    canvas.addEventListener(
      "webglcontextlost",
      () => {
        tablet.removeAttribute("data-rendered");
        model?.dispose();
        model = undefined;
      },
      options,
    );
    window.addEventListener("resize", resize, options);
    motion.addEventListener("change", () => finish(), options);
    window.addEventListener("pill:intro-release", () => finish(), options);
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) finish();
      },
      options,
    );
    timer = window.setTimeout(() => finish(true), duration);
    frame = requestAnimationFrame(tick);
    return () => {
      if (!ended) {
        cleanup();
        queueMicrotask(() => {
          if (!dialog.open && root.getAttribute("data-refresh-intro") === stamp)
            root.removeAttribute("data-refresh-intro");
        });
      }
      clearHandoff();
    };
  }, [pathname]);
  return (
    <dialog
      ref={panel}
      tabIndex={-1}
      aria-label="Pill Happens introduction"
      className={styles.screen}
      onCancel={(event) => {
        event.preventDefault();
        dismiss.current();
      }}
    >
      <div className={styles.veil}>
        <JournalBackground intro />
      </div>
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.ground} />
        <DivingPool />
        <div className={styles.diver} data-diver data-pose="sleep">
          <canvas />
        </div>
        <DivingPool front />
        <span className={styles.ripple} data-ripple />
        {(["sun", "moon"] as const).map((kind) => (
          <div
            key={kind}
            data-intro-orb=""
            data-sky={kind}
            className={styles.companion}
          >
            <CelestialArt kind={kind} />
          </div>
        ))}
      </div>
      <p className={styles.signature}>
        <BrandingOutlined {...headerBrandIconProps} />
        Pill Happens
      </p>
      <button
        className={styles.skip}
        onClick={() => dismiss.current()}
        type="button"
      >
        Skip intro <span aria-hidden>→</span>
      </button>
    </dialog>
  );
}
