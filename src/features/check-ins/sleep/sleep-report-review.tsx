"use client";

import { useId, useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { StatisticsLoading, type LoadingWork } from "@/components/statistics/statistics-loading";
import { reportLabels } from "./lib/sleep-cycle-report";
import {
  parseMorningSleepDraft,
  withSleepStageTotals,
  type MorningSleepDraft,
  type SleepReportDraft,
} from "./lib/morning-sleep";
import { SleepScoreSummary } from "./sleep-score-summary";
import { SleepReadingSections } from "./sleep-reading-sections";
import { DialogFooterNavigation } from "@/components/dialogs/dialog-footer-navigation";
import { IntakeLaunchButton } from "@/components/buttons/intake-launch-button";
import { DraftStatus } from "@/providers/journal-drafts";
import type { DraftStorageStatus } from "@/lib/journal-drafts";
import navigation from "@/components/dialogs/dialog-footer-navigation.module.css";
import fields from "./morning-sleep-fields.module.css";
import checkIn from "../daily-check-in.module.css";
import { SleepReportRecovery } from "./sleep-report-recovery";
import styles from "./sleep-cycle-import.module.css";
import motion from "./sleep-report-review.module.css";

export type ReportSource =
  | { retry?: boolean; image: () => Promise<File | null> }
  | { resume: true; retry?: never };
export function SleepReportReview({
  source,
  initial,
  draft,
  storageStatus,
  onDraft,
  onClose,
  disabled,
  onApply,
  onDiscard,
  onPaste,
  onFile,
}: {
  source: ReportSource;
  initial: MorningSleepDraft;
  draft: SleepReportDraft | undefined;
  storageStatus: DraftStorageStatus;
  onDraft: (draft: SleepReportDraft) => void;
  onClose: () => void;
  disabled: boolean;
  onApply: (values: MorningSleepDraft) => void;
  onDiscard: () => void;
  onPaste: () => void;
  onFile: (file: File) => void;
}) {
  const formId = useId();
  const [phase, setPhase] = useState<"loading" | "error" | "review">(
    "resume" in source ? "review" : "loading",
  );
  const [error, setError] = useState("");
  const [opening] = useState(initial);
  const baseline = draft?.baseline ?? opening;
  const values = draft?.values ?? opening;
  const edit = (values: MorningSleepDraft) => onDraft({ baseline, values });
  const readReport: LoadingWork = async (signal, progress) => {
    if (!("image" in source)) return;
    const file = await source.image();
    signal.throwIfAborted();
    if (!file) throw Error("No report image was selected.");
    const { readSleepCycleImage } =
      await import("./lib/read-sleep-cycle-image");
    signal.throwIfAborted();
    const fields = Object.keys(reportLabels).length;
    const result = await readSleepCycleImage(file, signal, (count) =>
      progress((count / fields) * 96),
    );
    signal.throwIfAborted();
    if (!Object.keys(result).length)
      throw Error(
        "No readings found. Try the full portrait report from Sleep Cycle.",
      );
    const converted = withSleepStageTotals({ ...opening, ...result });
    onDraft({ baseline: converted, values: converted });
  };
  if (phase === "error")
    return (
      <SleepReportRecovery
        message={error}
        disabled={disabled}
        onPaste={onPaste}
        onFile={onFile}
        onManual={() => setPhase("review")}
        onBack={onClose}
      />
    );
  if (phase === "review") {
    const validation = parseMorningSleepDraft(values);
    return (
      <div
        className={`${fields.fields} ${checkIn.form} ${motion.reveal}`}
        data-sleep-report-review
      >
        <SleepReadingSections
          id={formId}
          value={values}
          onChange={edit}
          disabled={disabled}
        />
        <SleepScoreSummary compact value={values} disabled={disabled} />
        <hr className={`${checkIn.sectionDivider} ${motion.applyDivider}`} />
        {validation.error && (
          <p role="alert" className={styles.hint}>
            {validation.error}
          </p>
        )}
        <IntakeLaunchButton
          action="report"
          face="#93c5fd"
          disabled={disabled || !!validation.error || !validation.value}
          onClick={() => onApply(values)}
        />
        <DraftStatus
          hasDraft={!!draft}
          restored={"resume" in source}
          status={storageStatus}
          copy={{
            idle: "Apply to your morning draft. Save Check-In to keep it.",
          }}
        />
        <DialogFooterNavigation>
          <div className="flex items-start gap-4">
            <button
              type="button"
              className={navigation.labeledControl}
              onClick={() => edit(baseline)}
            >
              <span className={navigation.face}>
                <RotateCcw />
              </span>
              Reset edits
            </button>
            <button
              type="button"
              className={navigation.labeledControl}
              onClick={onDiscard}
            >
              <span className={navigation.face}>
                <Trash2 />
              </span>
              Discard report
            </button>
          </div>
        </DialogFooterNavigation>
        <p className={`${styles.hint} text-center`}>
          Reset edits restores the imported readings. Close to keep this review
          for later, or discard it to leave your morning check-in as it is.
        </p>
      </div>
    );
  }
  return (
    <StatisticsLoading
      layout="dialog"
      label="Reading your night…"
      readyLabel="Readings ready"
      interruptedLabel="Couldn’t read this report"
      work={readReport}
      onComplete={() => setPhase("review")}
      onError={(reason) => {
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : "Couldn’t read this image.",
        );
        setPhase("error");
      }}
    />
  );
}
