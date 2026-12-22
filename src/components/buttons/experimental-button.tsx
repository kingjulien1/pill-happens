"use client";

import { useEffect, useId } from "react";
import { ArrowRight } from "lucide-react";
import {
  BrandingOutlined,
  intakeBrandSize,
  intakeBrandStroke,
} from "@/components/icons/branding-outlined";
import { useVisibleMotion } from "@/hooks/use-visible-motion";
import styles from "./experimental-button.module.css";

export function ExperimentalButton({
  todayCount,
  onClick,
}: {
  todayCount: number;
  onClick: () => void;
}) {
  const id = useId();
  const ref = useVisibleMotion<HTMLButtonElement>(true);
  useEffect(() => {
    const button = ref.current;
    const timeline = document.querySelector(
      "[data-today-layout] [data-check-in-timeline]",
    );
    const surface = button?.closest<HTMLElement>(
      ".intake-dock, .page-action-desktop",
    );
    if (!button || !timeline || !surface) return;
    const docked = surface.classList.contains("intake-dock");

    // Measure both stops at the end of the timeline. Keeping these distances on
    // the dock lets it carry its wash up the page without scroll-time reads.
    const measure = () => {
      const bedtime = timeline.querySelector(
        '[data-day-time-marker="end"] time',
      );
      const goal = timeline.querySelector(":scope > [data-check-in-trigger]");
      if (!bedtime) return;
      const bottom = surface.getBoundingClientRect().bottom;
      const scrollLeftToEnd = docked
        ? Math.max(
            0,
            document.documentElement.scrollHeight -
              window.innerHeight -
              window.scrollY,
          )
        : 0;
      const heightTo = (element: Element) =>
        bottom - element.getBoundingClientRect().bottom + scrollLeftToEnd;
      const buttonTop = bottom - button.getBoundingClientRect().top;
      surface.style.setProperty(
        "--launch-near-stop",
        Math.max(buttonTop, (buttonTop + heightTo(goal ?? bedtime)) / 2) + "px",
      );
      surface.style.setProperty(
        "--launch-far-stop",
        Math.max(buttonTop, heightTo(bedtime)) + "px",
      );
    };
    const observer = new ResizeObserver(measure);
    for (const element of [surface, timeline, document.body])
      observer.observe(element);
    measure();
    return () => {
      observer.disconnect();
      surface.style.removeProperty("--launch-near-stop");
      surface.style.removeProperty("--launch-far-stop");
    };
  }, [ref]);
  return (
    <button
      ref={ref}
      type="button"
      className={styles.button}
      data-intake-launch
      aria-labelledby={id}
      aria-describedby={id + "-count"}
      aria-haspopup="dialog"
      onClick={onClick}
    >
      <span className={styles.copy}>
        <strong id={id} className={styles.title}>
          <BrandingOutlined
            size={intakeBrandSize}
            strokeWidth={intakeBrandStroke}
            animated="breathe"
          />
          Lil’ Log
        </strong>
        <span aria-hidden="true" className={styles.dot}>
          ·
        </span>
        <span className={styles.note} id={id + "-count"}>
          we’re at <b>{todayCount}</b> loggies
        </span>
      </span>
      <ArrowRight className={styles.arrow} aria-hidden="true" />
    </button>
  );
}
