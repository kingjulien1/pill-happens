"use client";

import { ActionIcon } from "./action-icon";
import styles from "./save-status-line.module.css";

type Tone = "normal" | "saved" | "restored" | "warning";
type Status = { text: string; tone?: Tone };

export function SavedDraftIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      className={styles.savedIcon}>
      <circle cx="12" cy="12" r="9" />
      <path className={styles.check} pathLength="1" d="m7.8 12.2 2.8 2.8 5.7-6" />
      <circle className={styles.echo} cx="12" cy="12" r="9" strokeWidth="1" />
    </svg>
  );
}

export function SaveStatusLine({ text, tone = "normal" }: Status) {
  return (
    <span className={styles.line} data-save-status-line="" role="status">
      <span className={styles.caption} data-tone={tone}>
        {tone === "saved" || tone === "restored" ? <SavedDraftIcon /> : <ActionIcon
          name={tone === "warning" ? "retry" : "save"}
          className={styles.icon}
        />}
        <span className={styles.text}>{text}</span>
      </span>
    </span>
  );
}
