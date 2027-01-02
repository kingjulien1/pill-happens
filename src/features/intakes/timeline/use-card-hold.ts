"use client";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";

const HOLD_MS = 915;

/** Recognizes one stationary primary press. A completed hold consumes only
 * its own release. The next physical press or key is a new interaction. */
export function useCardHold(enabled: boolean) {
  const [phase, setPhase] = useState<"idle" | "holding" | "open">("idle");
  const pending = useRef<AbortController | null>(null);
  const opening = useRef<AbortController | null>(null);
  const skipClick = useRef(false);

  useEffect(
    () => () => {
      pending.current?.abort();
      opening.current?.abort();
    },
    [enabled],
  );

  function open() {
    pending.current?.abort();
    setPhase("open");
  }
  function close() {
    opening.current?.abort();
    setPhase("idle");
  }
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!enabled || event.button !== 0 || !event.isPrimary) return;
    pending.current?.abort();
    skipClick.current = false;
    const { pointerId, clientX, clientY, pointerType } = event;
    const contact = new AbortController();
    pending.current = contact;
    const { signal } = contact;
    const begin = window.setTimeout(() => setPhase("holding"), 150);
    const finish = window.setTimeout(() => {
      open();
      skipClick.current = true;
      const tail = new AbortController();
      opening.current = tail;
      const capture = { capture: true, signal: tail.signal };
      // Safari can retarget compatibility mouse events after opening a portal.
      // Guard the opening sequence before document-level outside-press listeners.
      const consume = (e: Event) => {
        if (
          e instanceof globalThis.MouseEvent &&
          (e.button !== 0 || (e.type === "click" && e.detail === 0))
        )
          return;
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
      };
      if (pointerType === "touch") {
        window.addEventListener("touchend", consume, {
          ...capture,
          passive: false,
        });
      }
      for (const type of ["mousedown", "mouseup", "click"] as const)
        window.addEventListener(type, consume, capture);
      const next = () => {
        tail.abort();
        skipClick.current = false;
      };
      // Compatibility clicks can arrive after pointerup. Retire the listeners
      // after that brief tail even if the user leaves the menu open to read.
      let expiry: number | undefined;
      const released = (e: globalThis.PointerEvent) => {
        if (e.pointerId === pointerId) expiry = window.setTimeout(next, 750);
      };
      window.addEventListener("pointerup", released, capture);
      window.addEventListener("pointercancel", released, capture);
      window.addEventListener("pointerdown", next, capture);
      window.addEventListener("keydown", next, capture);
      // Only leaving the window ends the guard. Capturing descendant blur here
      // would disarm it precisely when the popup takes focus on a second hold.
      window.addEventListener("blur", next, { signal: tail.signal });
      tail.signal.addEventListener(
        "abort",
        () => {
          window.clearTimeout(expiry);
          opening.current = null;
        },
        { once: true },
      );
    }, HOLD_MS);
    function cancel() {
      contact.abort();
      setPhase("idle");
    }
    function release(e: globalThis.PointerEvent) {
      if (e.pointerId === pointerId) cancel();
    }
    window.addEventListener(
      "pointermove",
      (e) => {
        if (
          e.pointerId === pointerId &&
          Math.hypot(e.clientX - clientX, e.clientY - clientY) > 9
        ) {
          skipClick.current = true;
          cancel();
        }
      },
      { signal },
    );
    window.addEventListener("pointerup", release, { signal });
    window.addEventListener("pointercancel", release, { signal });
    window.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerId !== pointerId) cancel();
      },
      { signal, capture: true },
    );
    window.addEventListener("blur", cancel, { signal });
    window.addEventListener("scroll", cancel, { signal, capture: true });
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(begin);
        clearTimeout(finish);
        pending.current = null;
      },
      { once: true },
    );
  }
  return {
    phase: enabled ? phase : "idle",
    open,
    close,
    openingGesture: () => !!opening.current,
    handlers: {
      onPointerDown: pointerDown,
      onClickCapture(event: MouseEvent) {
        if (skipClick.current && event.detail !== 0) {
          event.preventDefault();
          event.stopPropagation();
          skipClick.current = false;
        }
      },
      onContextMenu(event: MouseEvent) {
        if (!enabled) return;
        event.preventDefault();
        if (!pending.current && !opening.current) open();
      },
      onKeyDown(event: KeyboardEvent) {
        if (
          enabled &&
          (event.key === "ContextMenu" ||
            (event.shiftKey && event.key === "F10"))
        ) {
          event.preventDefault();
          open();
        }
      },
    },
  };
}
