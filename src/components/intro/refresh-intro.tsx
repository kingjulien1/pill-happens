"use client";

import { HeartHandshake } from "lucide-react";
import { type CSSProperties, useEffect, useRef } from "react";
import {
  BrandingOutlined,
  headerBrandIconProps,
} from "@/components/icons/branding-outlined";
import { INTRO_DURATION_MS, INTRO_ENTRY_MS, INTRO_EXIT_MS, INTRO_EXIT_START_MS, INTRO_WEAVE_MS } from "./refresh-intro-boot";
import styles from "./refresh-intro.module.css";

/** The poster is available with the first document paint. Three.js is fetched
 * only when this document is actually playing its refresh introduction. */
export function RefreshIntro() {
  const panel = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const dismiss = useRef<() => void>(() => {});
  useEffect(() => {
    const dialog = panel.current;
    const host = stage.current;
    const root = document.documentElement;
    if (!dialog || !host || !root.hasAttribute("data-refresh-intro")) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    let stopped = false;
    let disposeScene: (() => void) | undefined;
    const start = performance.now();
    const timer = setTimeout(finish, INTRO_DURATION_MS);
    function cleanup() {
      if (stopped) return;
      stopped = true;
      listeners.abort();
      clearTimeout(timer);
      disposeScene?.();
      disposeScene = undefined;
      dialog?.close();
      dialog?.removeAttribute("data-playing");
      host?.removeAttribute("data-rendered");
    }
    function finish() {
      root.removeAttribute("data-refresh-intro");
      cleanup();
    }
    dismiss.current = finish;
    if (motion.matches || document.hidden) {
      finish();
      return;
    }
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    dialog.setAttribute("data-playing", "");
    window.dispatchEvent(new Event("pill:intro-mounted"));
    const onVisibility = () => {
      if (document.hidden) finish();
    };
    motion.addEventListener("change", finish, options);
    window.addEventListener("pill:intro-release", finish, options);
    document.addEventListener("visibilitychange", onVisibility, options);
    void import("./capsule-bloom")
      .then(({ playCapsuleBloom }) => {
        if (!stopped && performance.now() - start < INTRO_DURATION_MS - 1200) {
          disposeScene = playCapsuleBloom(host, start);
        }
      })
      .catch(() => {
        /* The animated poster uses the same exit and deadline. */
      });
    return cleanup;
  }, []);
  return (
    <dialog
      ref={panel}
      tabIndex={-1}
      className={styles.screen}
      aria-label="Pill Happens introduction"
      style={{
        "--intro-duration": `${INTRO_DURATION_MS}ms`,
        "--intro-entry": `${INTRO_ENTRY_MS}ms`,
        "--intro-weave": `${INTRO_WEAVE_MS}ms`,
        "--intro-exit-start": `${INTRO_EXIT_START_MS}ms`,
        "--intro-exit": `${INTRO_EXIT_MS}ms`,
      } as CSSProperties}
      onCancel={(event) => {
        event.preventDefault();
        dismiss.current();
      }}
    >
      <div className={styles.atmosphere} aria-hidden="true">
        <div className={styles.nebula} />
      </div>
      <div ref={stage} className={styles.stage} aria-hidden="true">
        <div className={styles.poster}>
          <div className={styles.capsule} />
        </div>
      </div>
      <p className={styles.signature}>
        <BrandingOutlined
          className={styles.brandIcon}
          {...headerBrandIconProps}
        />
        Pill Happens
      </p>
      <button className={styles.skip} onClick={() => dismiss.current()}>
        Skip intro <span aria-hidden="true">→</span>
      </button>
      <p className={styles.welcome}>
        <HeartHandshake aria-hidden="true" strokeWidth={2.4} />
        So glad you’re here.
      </p>
    </dialog>
  );
}
