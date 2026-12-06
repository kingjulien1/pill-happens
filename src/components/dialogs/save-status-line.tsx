"use client";

import { ActionIcon } from "@/components/icons/action-icon";
import styles from "./save-status-line.module.css";

type Tone = "normal" | "saved" | "restored" | "warning";
type Status = { text: string; tone?: Tone };

export function SavedDraftIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.46"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={styles.savedIcon}
    >
      <circle className={styles.rim} cx="12" cy="12" r="9" pathLength="100" />
      <g className={styles.flares} strokeWidth="1.25">
        <path d="m3.3 5.2-2-1.6m19.4 1.6 2-1.6M3.3 18.8l-2 1.6m19.4-1.6 2 1.6" />
        <path d="M12 1V-1.5M12 23v2.5" strokeWidth=".85" />
      </g>
      <path
        className={styles.check}
        pathLength="1"
        d="m7.8 12.2 2.8 2.8 5.7-6"
      />
      <circle className={styles.echo} cx="12" cy="12" r="9" strokeWidth="1" />
    </svg>
  );
}

export function SaveStatusLine({ text, tone = "normal" }: Status) {
  return (
    <span className={styles.line} data-save-status-line="" role="status">
      <span className={styles.caption} data-tone={tone}>
        {tone === "saved" || tone === "restored" ? (
          <SavedDraftIcon />
        ) : (
          <ActionIcon
            name={tone === "warning" ? "retry" : "save"}
            className={styles.icon}
          />
        )}
        <span className={styles.text}>{text}</span>
      </span>
    </span>
  );
}
