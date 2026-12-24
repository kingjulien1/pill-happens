"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";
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
    // A non-modal overlay can open without moving focus away from the page.
    dialog.open = true;
    dialog.setAttribute("data-playing", "");
    const start = performance.now();
    window.dispatchEvent(new Event("pill:intro-mounted"));
    const onVisibility = () => {
      if (document.hidden) finish();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    const onPagePress = (event: PointerEvent) => {
      if (event.target instanceof Node && !dialog.contains(event.target))
        finish();
    };
    window.addEventListener("keydown", onKey, options);
    window.addEventListener("pointerdown", onPagePress, {
      ...options,
      capture: true,
    });
    motion.addEventListener("change", finish, options);
    window.addEventListener("pill:intro-release", finish, options);
    document.addEventListener("visibilitychange", onVisibility, options);
    void import("./capsule-ribbon")
      .then(({ playCapsuleRibbon }) => {
        if (!stopped && performance.now() - start < INTRO_DURATION_MS - 1200) {
          disposeScene = playCapsuleRibbon(host, start);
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
      style={{ "--intro-duration": `${INTRO_DURATION_MS}ms` } as CSSProperties}
      onCancel={(event) => {
        event.preventDefault();
        dismiss.current();
      }}
    >
      <div ref={stage} className={styles.stage} aria-hidden="true">
        <div className={styles.poster}>
          <div className={styles.shells}>
            <i />
            <i />
            <span />
          </div>
        </div>
      </div>
      <button className={styles.skip} onClick={() => dismiss.current()}>
        Skip intro <span aria-hidden="true">→</span>
      </button>
    </dialog>
  );
}
