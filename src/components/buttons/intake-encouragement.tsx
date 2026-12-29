"use client";

import { useLayoutEffect, useRef } from "react";
import { Heart } from "lucide-react";
import { encouragements } from "./intake-encouragements";
import styles from "./intake-launch-button.module.css";

export function IntakeEncouragement() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const line = ref.current;
    const container = line?.parentElement;
    if (!line || !container) return;
    let mounted = true;
    const start = Math.floor(Math.random() * encouragements.length);
    function fit() {
      if (!mounted || !line || !container?.clientWidth) return;
      if (line.textContent && line.scrollWidth <= line.clientWidth) return;
      for (let i = 0; i < encouragements.length; i++) {
        line.textContent = encouragements[(start + i) % encouragements.length];
        if (line.scrollWidth <= line.clientWidth) return;
      }
      line.textContent = "";
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    document.fonts.ready.then(fit);
    return () => {
      mounted = false;
      observer.disconnect();
    };
  }, []);
  return (
    <p
      className={styles.encouragement}
      data-intake-encouragement=""
    >
      <Heart aria-hidden="true" fill="currentColor" />
      <span ref={ref} />
    </p>
  );
}
