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
    let stopped = false;
    let disposeScene: (() => void) | undefined;
    const timer = setTimeout(finish, INTRO_DURATION_MS);
    function cleanup() {
      stopped = true;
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
    const start = performance.now();
    window.dispatchEvent(new Event("pill:intro-mounted"));
    const onVisibility = () => {
      if (document.hidden) finish();
    };
    motion.addEventListener("change", finish);
    window.addEventListener("pill:intro-release", finish);
    document.addEventListener("visibilitychange", onVisibility);
    void import("./intake-press")
      .then(({ playIntakePress }) => {
        if (!stopped && performance.now() - start < INTRO_DURATION_MS - 1200) {
          disposeScene = playIntakePress(host, start);
        }
      })
      .catch(() => {
        /* The animated poster uses the same exit and deadline. */
      });
    return () => {
      motion.removeEventListener("change", finish);
      window.removeEventListener("pill:intro-release", finish);
      document.removeEventListener("visibilitychange", onVisibility);
      cleanup();
    };
  }, []);
  return (
    <dialog
      ref={panel}
      tabIndex={-1}
      className={styles.screen}
      aria-labelledby="refresh-intro-title"
      style={{ "--intro-duration": `${INTRO_DURATION_MS}ms` } as CSSProperties}
      onCancel={(event) => {
        event.preventDefault();
        dismiss.current();
      }}
    >
      <div className={styles.composition}>
        <div ref={stage} className={styles.stage} aria-hidden="true">
          <div className={styles.poster}>
            <div className={styles.miniPress}>
              <span className={styles.miniCapsule} />
              <span className={styles.miniTicket}>Intake log</span>
            </div>
          </div>
        </div>
        <div className={styles.signature}>
          <h1 id="refresh-intro-title">
            Pill happens<span>.</span>
          </h1>
        </div>
      </div>
      <button className={styles.skip} onClick={() => dismiss.current()}>
        Skip intro <span aria-hidden="true">→</span>
      </button>
    </dialog>
  );
}
