"use client";

import { useId, useRef } from "react";
import {
  ArrowLeft,
  Aperture,
  ClipboardPaste,
  FolderOpen,
  Image as PhotoIcon,
  PencilLine,
  ScanLine,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import checkIn from "./daily-check-in.module.css";
import { DraftStatusDisplay } from "./journal-drafts";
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
    <div className={styles.group} data-sleep-import-error>
      <span className={styles.robotStage} aria-hidden="true">
        {["right", "left"].map((side) => (
          <svg
            key={side}
            className={styles.signalField}
            data-side={side}
            viewBox="0 -72 100 100"
            preserveAspectRatio="none"
            fill="none"
          >
            {[0, 1, 2].map((pulse) => (
              <path
                key={pulse}
                d="M72 -69C88 -54 98 -20 98 23"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
        ))}
        <svg
          className={styles.robot}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.35}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect
            className={styles.robotHead}
            pathLength="100"
            x="4"
            y="8"
            width="16"
            height="12"
            rx="2"
          />
          <path d="M12 8V4M2 14h2M20 14h2" />
          <path className={styles.antenna} d="M12 4H8" />
          <g className={styles.eyePair}>
            <path className={styles.robotEyes} d="M9 13v2M15 13v2" />
            <path className={styles.laughingEyes} d="m7.8 14.4 1.2-1.2 1.2 1.2m3.6 0 1.2-1.2 1.2 1.2" />
          </g>
          <path
            className={styles.robotX}
            d="m21.8 16.4 2.4 2.4m0-2.4-2.4 2.4"
          />
        </svg>
      </span>
      <section className={styles.panel} aria-labelledby={title}>
        <TriangleAlert className={styles.warning} strokeWidth={1.75} aria-hidden="true" />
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
          <h4>
            <Aperture aria-hidden="true" strokeWidth={2.5} />
            Get the whole night in frame
          </h4>
          <p>
            In Sleep Cycle, share the tall report with the score at the top and
            the sound readings at the bottom. Choose <b>Copy Image</b> to paste
            it here, or <b>Save Image</b> to open it from Photos or Files.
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
      <div className={styles.draftMessage}>
        <DraftStatusDisplay text="Your morning draft is safe. You can also enter just the readings you know." />
      </div>
    </div>
  );
}
