"use client";

import {
  createContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import styles from "./dialog-reset-sweep.module.css";

type Phase = "folding" | null;
export const DialogResetSweep = createContext<{
  begin: (reset?: () => void, after?: () => void) => void;
} | null>(null);

export function useDialogResetSweep() {
  const [phase, setPhase] = useState<Phase>(null);
  const completed = useRef<(() => void) | undefined>(undefined);
  const controls = useMemo(
    () => ({
      begin(reset?: () => void, after?: () => void) {
        // The confirmed discard is durable even if the PWA closes mid-fold.
        reset?.();
        completed.current = after;
        setPhase("folding");
      },
    }),
    [],
  );
  useEffect(() => {
    if (!phase) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const finish = () => {
      const after = completed.current;
      completed.current = undefined;
      setPhase(null);
      after?.();
    };
    const timer = setTimeout(finish, motion.matches ? 0 : 620);
    motion.addEventListener("change", finish);
    window.addEventListener("pagehide", finish);
    return () => {
      clearTimeout(timer);
      motion.removeEventListener("change", finish);
      window.removeEventListener("pagehide", finish);
    };
  }, [phase]);
  return { phase, controls };
}

/** The written slip folds into its crease and a clean leaf turns toward the reader. */
export function DialogSweepVeil() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const surface = ref.current?.closest<HTMLElement>("[data-dialog-surface]");
    const scroller = surface?.querySelector<HTMLElement>(
      "[data-dialog-scroll]",
    );
    scroller?.scrollTo({ top: 0, behavior: "instant" });
    ref.current?.focus({ preventScroll: true });
    return () => {
      requestAnimationFrame(() => {
        if (!surface?.isConnected || surface.hasAttribute("data-reset-phase"))
          return;
        scroller?.scrollTo({ top: 0, behavior: "instant" });
        const target = surface.querySelector<HTMLElement>(
          '[data-slot="dialog-title"], [data-slot="drawer-title"], [data-modal-close]',
        );
        target?.focus({ preventScroll: true });
      });
    };
  }, []);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      className={styles.veil}
      data-sweep="folding"
    >
      <span className="sr-only">Draft reset</span>
      <span aria-hidden className={styles.paper}>
        <i />
        <i />
        <i />
      </span>
      <span aria-hidden className={styles.fresh} />
    </div>
  );
}
