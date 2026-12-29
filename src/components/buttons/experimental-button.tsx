"use client";

import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import {
  BrandingOutlined,
  intakeBrandSize,
  intakeBrandStroke,
} from "@/components/icons/branding-outlined";
import styles from "./experimental-button.module.css";

export function ExperimentalButton({
  todayCount,
  onClick,
  describedBy,
}: {
  todayCount: number;
  describedBy?: string;
  onClick: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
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
      const lastCheckIn = timeline.querySelector(
        ':scope > [data-check-in-trigger]:has(+ [data-day-time-marker="end"])',
      );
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
        Math.max(buttonTop, (buttonTop + heightTo(lastCheckIn ?? bedtime)) / 2) + "px",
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
    <IntakeActionButton
      ref={ref}
      launcher
      type="button"
      data-intake-launch
      aria-haspopup="dialog"
      aria-describedby={describedBy}
      onClick={onClick}
      detail={<>we’re at <b>{todayCount}</b> loggies</>}
    >
      Lil’ Log
    </IntakeActionButton>
  );
}

/** Shared launch and submit face. Only the Today launcher measures the timeline. */
export function IntakeActionButton({
  children,
  detail,
  disabled,
  showLockBadge,
  launcher,
  "aria-describedby": describedBy,
  ...props
}: Omit<ComponentProps<"button">, "className"> & { detail?: ReactNode; showLockBadge?: boolean; launcher?: boolean }) {
  const id = useId();
  return (
    <button
      {...props}
      data-daily-action-face={launcher || undefined}
      className={launcher ? styles.launch : styles.button}
      disabled={disabled}
      aria-labelledby={id}
      aria-describedby={[detail && id + "-detail", describedBy].filter(Boolean).join(" ") || undefined}
    >
      {showLockBadge && (
        <span className={styles.lockBadge} aria-hidden="true"><LockKeyhole /></span>
      )}
      <span className={styles.copy}>
        <strong id={id} className={styles.title}>
          <BrandingOutlined size={intakeBrandSize} strokeWidth={intakeBrandStroke} />
          {children}
        </strong>
        {detail && (
          <>
            <span aria-hidden="true" className={styles.dot}>·</span>
            <span className={styles.note} id={id + "-detail"}>{detail}</span>
          </>
        )}
      </span>
      <ArrowRight className={styles.arrow} aria-hidden="true" />
    </button>
  );
}
