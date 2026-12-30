"use client";

import { HeartHandshake } from "lucide-react";
import { type CSSProperties, useEffect, useRef } from "react";
import {
  BrandingOutlined,
  headerBrandIconProps,
} from "@/components/icons/branding-outlined";
import { JournalBackground } from "@/components/layout/journal-background";
import { animateCapsule, CapsuleSculpture } from "./capsule-sculpture";
import { INTRO_DURATION_MS, INTRO_FADE_MS } from "./refresh-intro-boot";
import styles from "./refresh-intro.module.css";

export function RefreshIntro() {
  const panel = useRef<HTMLDialogElement>(null);
  const sculpture = useRef<SVGSVGElement>(null);
  const dismiss = useRef<() => void>(() => {});
  useEffect(() => {
    const dialog = panel.current;
    const svg = sculpture.current;
    const root = document.documentElement;
    const stamp = root.getAttribute("data-refresh-intro");
    if (!dialog || !svg || stamp === null) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const start = Number(stamp);
    const mounted = performance.now();
    const elapsed = Math.max(0, mounted - start);
    if (
      !Number.isFinite(elapsed) ||
      elapsed >= INTRO_DURATION_MS ||
      motion.matches ||
      document.hidden ||
      root.hasAttribute("data-zoomed")
    ) {
      root.removeAttribute("data-refresh-intro");
      return;
    }
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    let frame = 0;
    const timer = setTimeout(finish, INTRO_DURATION_MS - elapsed);
    function cleanup() {
      listeners.abort();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      dialog?.close();
      dialog?.removeAttribute("data-playing");
    }
    function finish() {
      root.removeAttribute("data-refresh-intro");
      cleanup();
    }
    dismiss.current = finish;
    const draw = animateCapsule(svg);
    // Keep the first painted pose on late hydration. Shorten the turn's arc
    // rather than rushing it to a finish before the fixed document deadline.
    const turnDuration = Math.max(
      INTRO_DURATION_MS * 0.8,
      INTRO_DURATION_MS - elapsed,
    );
    const tick = (time: number) => {
      if (time - start >= INTRO_DURATION_MS) return finish();
      draw((time - mounted) / turnDuration);
      frame = requestAnimationFrame(tick);
    };

    // Budget from the document boot. Slow hydration plays only the remainder.
    dialog.style.setProperty("--intro-offset", `-${elapsed}ms`);
    draw(0);
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    dialog.setAttribute("data-playing", "");
    window.dispatchEvent(new Event("pill:intro-mounted"));
    frame = requestAnimationFrame(tick);
    motion.addEventListener("change", finish, options);
    window.addEventListener("pill:intro-release", finish, options);
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) finish();
      },
      options,
    );
    return cleanup;
  }, []);
  return (
    <dialog
      ref={panel}
      tabIndex={-1}
      className={styles.screen}
      aria-label="Pill Happens introduction"
      style={
        {
          "--intro-duration": `${INTRO_DURATION_MS}ms`,
          "--intro-fade": `${INTRO_FADE_MS}ms`,
        } as CSSProperties
      }
      onCancel={(event) => {
        event.preventDefault();
        dismiss.current();
      }}
    >
      <JournalBackground intro />
      <div className={styles.stage} aria-hidden="true">
        <CapsuleSculpture svgRef={sculpture} />
      </div>
      <p className={styles.signature}>
        <BrandingOutlined
          className={styles.brandIcon}
          {...headerBrandIconProps}
        />
        Pill Happens
      </p>
      <button
        type="button"
        className={styles.skip}
        onClick={() => dismiss.current()}
      >
        Skip intro <span aria-hidden="true">→</span>
      </button>
      <p className={styles.welcome}>
        <HeartHandshake aria-hidden="true" strokeWidth={2.4} /> So glad you’re
        here.
      </p>
    </dialog>
  );
}
