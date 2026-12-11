"use client";

import { useEffect, useRef, type RefObject } from "react";
import styles from "./intake-star-field.module.css";

export function IntakeStarField({
  frame,
}: {
  frame: RefObject<HTMLDivElement | null>;
}) {
  const upper = useRef<HTMLSpanElement>(null);
  const lower = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = frame.current;
    const top = upper.current;
    const bottom = lower.current;
    if (!host || !top || !bottom) return;
    let timer: ReturnType<typeof setInterval> | undefined;

    function spawn() {
      if (!top || !bottom) return;
      const roll = Math.random();
      const available = [...top.children, ...bottom.children].filter(
        (cell) =>
          !cell.firstElementChild &&
          cell.clientWidth >= (roll < 0.65 ? 8 : roll < 0.9 ? 22 : 128),
      );
      if (!available.length) return;
      const cell = available[Math.floor(Math.random() * available.length)];
      const star = document.createElement("i");
      star.className =
        roll < 0.65 ? styles.pin : roll < 0.9 ? styles.twinkle : styles.comet;
      // Percentage offsets of opposite sign keep the entire sprite's box inside its lane.
      const x = Math.random() * 100;
      const y = Math.random() * 100;
      star.style.left = x + "%";
      star.style.top = y + "%";
      star.style.translate = `-${x}% -${y}%`;
      star.onanimationend = (event) => {
        if (event.target === star) star.remove();
      };
      cell.append(star);
    }

    function clearStars() {
      for (const cell of [
        ...(top?.children ?? []),
        ...(bottom?.children ?? []),
      ])
        cell.replaceChildren();
    }

    function sync() {
      if (host?.dataset.active === "true") {
        // One independent clock. A late frame never replays missed spawns.
        timer ??= setInterval(spawn, 600);
      } else {
        clearInterval(timer);
        timer = undefined;
        clearStars();
      }
    }
    const observer = new MutationObserver(sync);
    observer.observe(host, {
      attributes: true,
      attributeFilter: ["data-active"],
    });
    sync();
    return () => {
      observer.disconnect();
      clearInterval(timer);
      clearStars();
    };
  }, [frame]);

  return (
    <>
      <span ref={upper} className={styles.upper} aria-hidden="true">
        <span />
        <span />
      </span>
      <span ref={lower} className={styles.lower} aria-hidden="true">
        <span />
        <span />
      </span>
    </>
  );
}
