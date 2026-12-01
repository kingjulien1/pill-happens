"use client";

import { useId, useRef } from "react";
import {
  ArrowLeft,
  ClipboardPaste,
  FolderOpen,
  Image as PhotoIcon,
  PencilLine,
  ScanLine,
  Sparkles,
} from "lucide-react";
import checkIn from "./daily-check-in.module.css";
import styles from "./sleep-report-recovery.module.css";

export function SleepReportRecovery({
  message,
  disabled,
  onPaste,
  onFile,
  onManual,
  onBack,
}: {
  message: string;
  disabled: boolean;
  onPaste: () => void;
  onFile: (file: File) => void;
  onManual: () => void;
  onBack: () => void;
}) {
  const title = useId();
  const file = useRef<HTMLInputElement>(null);
  return (
    <section
      className={styles.panel}
      aria-labelledby={title}
      data-sleep-import-error
    >
      <header className={styles.header}>
        <div className={styles.emblem} aria-hidden="true">
          <ScanLine className={styles.scanner} />
          <PhotoIcon className={styles.photo} />
          <Sparkles className={styles.spark} />
        </div>
        <div role="alert">
          <h3 id={title}>Report couldn’t be read</h3>
          <p>{message}</p>
        </div>
      </header>
      <hr className={checkIn.sectionDivider} />
      <div className={styles.help}>
        <h4>Get the whole night in frame</h4>
        <p>
          In Sleep Cycle, share the tall report with the score at the top and
          the sound readings at the bottom. Choose <b>Copy Image</b> to paste it
          here, or <b>Save Image</b> to open it from Photos or Files.
        </p>
        <p>
          Your morning draft is safe. You can also enter just the readings you
          know.
        </p>
      </div>
      <input
        hidden
        ref={file}
        type="file"
        accept="image/*"
        aria-label="Choose another sleep report"
        onChange={(event) => {
          const selected = event.target.files?.[0];
          event.target.value = "";
          if (selected) onFile(selected);
        }}
      />
      <div
        className={styles.actions}
        role="group"
        aria-label="Report recovery options"
      >
        <button type="button" disabled={disabled} onClick={onPaste}>
          <ClipboardPaste />
          <span>Paste again</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => file.current?.click()}
        >
          <FolderOpen />
          <span>Choose file</span>
        </button>
        <button type="button" disabled={disabled} onClick={onManual}>
          <PencilLine />
          <span>Enter manually</span>
        </button>
        <button type="button" onClick={onBack}>
          <ArrowLeft />
          <span>Back to import</span>
        </button>
      </div>
    </section>
  );
}
