import { Moon, Sun, SunMoon } from "lucide-react";
import styles from "./navigation-card-marks.module.css";

export function TodayMark() {
  return (
    <span className={styles.sky} aria-hidden="true">
      <SunMoon className={styles.twilight} />
      <Sun className={styles.sun} />
      <Moon className={styles.moon} />
      <svg className={styles.dust} viewBox="0 0 24 24" fill="currentColor">
        <path
          className={styles.flare}
          d="m18.7 2 .65 2.3 2.3.65-2.3.65-.65 2.3-.65-2.3-2.3-.65 2.3-.65z"
        />
        <circle className={styles.grain} cx="21" cy="10" r=".95" />
        <circle className={styles.grain} cx="13.8" cy="3" r=".65" />
      </svg>
    </span>
  );
}

export function CurrentPageMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      data-current-page-mark
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.6" strokeWidth="1.45" opacity=".65" />
      <g className={styles.orbit}>
        <path d="M3.4 12A8.6 8.6 0 0 1 12 3.4" strokeWidth="1.9" />
        <circle cx="12" cy="3.4" r="1.35" fill="currentColor" />
      </g>
      <path
        className={styles.tick}
        pathLength="1"
        d="m7.9 12.1 2.7 2.8 5.7-5.8"
        strokeWidth="2.25"
      />
      <path
        className={styles.tip}
        d="m18 4 .5 1.65 1.65.5-1.65.5L18 8.3l-.5-1.65-1.65-.5 1.65-.5Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}
