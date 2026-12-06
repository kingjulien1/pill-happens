"use client";

import { type AnimationEvent, useId, useRef } from "react";
import {
  ArrowLeft,
  Aperture,
  ClipboardPaste,
  FolderOpen,
  PencilLine,
} from "lucide-react";
import { DialogFooterButton } from "@/components/dialogs/dialog-footer-navigation";
import { DraftStatusDisplay } from "@/providers/journal-drafts";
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
  const helpTitle = useId();
  const file = useRef<HTMLInputElement>(null);
  const antenna = useRef<SVGPathElement>(null);

  function launchRadioWave({ currentTarget: arc }: AnimationEvent<SVGPathElement>) {
    const arm = antenna.current;
    const field = arc.ownerSVGElement;
    const armMatrix = arm?.getScreenCTM();
    const fieldMatrix = field?.getScreenCTM();
    if (!arm || !field || !armMatrix || !fieldMatrix) return;

    // Capture the antenna's pose once. Each outgoing wave keeps its own launch ray.
    const toField = fieldMatrix.inverse().multiply(armMatrix);
    const length = arm.getTotalLength();
    const joint = arm.getPointAtLength(0).matrixTransform(toField);
    const tip = arm.getPointAtLength(length).matrixTransform(toField);
    const dx = tip.x - joint.x;
    const dy = tip.y - joint.y;
    const cap = parseFloat(getComputedStyle(arm).strokeWidth) / (2 * length);
    const x = tip.x + dx * cap;
    const y = tip.y + dy * cap;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const reach = Math.max(0, (dx < 0 ? x : field.clientWidth - x) - 6);
    arc.parentElement?.setAttribute("transform", `translate(${x} ${y}) rotate(${angle}) scale(${reach})`);
  }

  return (
    <div className={styles.group} data-sleep-import-error>
      <span className={styles.robotStage} aria-hidden="true">
        <span className={styles.shadowField}>
          <span />
          <span />
          <span />
        </span>
        <svg className={styles.signalField} fill="none">
          {[0, 1, 2].map((pulse) => (
            <g key={pulse} transform="scale(0)">
              <path
                d="M.8 -.6 A1 1 0 0 1 .8 .6"
                vectorEffect="non-scaling-stroke"
                onAnimationStart={launchRadioWave}
                onAnimationIteration={launchRadioWave}
              />
            </g>
          ))}
        </svg>
        <svg
          className={styles.robot}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="var(--robot-stroke)"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <g className={styles.robotBody}>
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
            <g transform="translate(12 4)">
              <g className={styles.antennaSwivel}>
                <path ref={antenna} className={styles.antenna} d="M0 0H-4" />
              </g>
            </g>
            <g className={styles.eyePair}>
              <path className={styles.robotEyes} d="M9 13v2M15 13v2" />
              <path className={styles.laughingEyes} d="m7.8 14.4 1.2-1.2 1.2 1.2m3.6 0 1.2-1.2 1.2 1.2" />
            </g>
          </g>
          <g transform="translate(24 20)">
            <path className={styles.robotX} d="m-1.2-1.2 2.4 2.4m0-2.4-2.4 2.4" />
          </g>
        </svg>
      </span>
      <div className={styles.errorSummary} role="alert">
        <h3>Report Couldn’t Be Read</h3>
        <p>{message}</p>
      </div>
      <section className={styles.panel} aria-labelledby={helpTitle}>
        <h4 id={helpTitle}>
          <Aperture aria-hidden="true" strokeWidth={2.5} />
          Get the whole night in frame
        </h4>
        <p>
          Share the full report from Sleep Cycle, from the score at the top to
          the sound readings at the bottom.
        </p>
        <dl className={styles.routes}>
          <div>
            <dt>Copy Image</dt>
            <dd>Then use Paste again below.</dd>
          </div>
          <div>
            <dt>Save Image</dt>
            <dd>Use Choose file to open it from Photos or Files.</dd>
          </div>
        </dl>
      </section>
      <div className={styles.draftMessage}>
        <DraftStatusDisplay text="Your morning draft is safe. You can also enter just the readings you know." />
      </div>
      <div className={styles.actions} role="group" aria-label="Report recovery options">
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
        <DialogFooterButton icon={ClipboardPaste} label="Paste again" onClick={onPaste} disabled={disabled} />
        <DialogFooterButton icon={FolderOpen} label="Choose file" onClick={() => file.current?.click()} disabled={disabled} />
        <DialogFooterButton icon={PencilLine} label="Enter manually" onClick={onManual} disabled={disabled} />
        <DialogFooterButton icon={ArrowLeft} label="Back to import" onClick={onBack} />
      </div>
    </div>
  );
}
