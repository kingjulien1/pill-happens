"use client";

import { DraftResetTarget } from "@/components/dialogs/draft-reset-target";
import { useId, useState } from "react";
import { CloudCheck, CloudUpload, RotateCcw, Trash2 } from "lucide-react";
import {
  StatisticsLoading,
  type LoadingWork,
} from "@/components/statistics/statistics-loading";
import { reportLabels } from "./lib/sleep-cycle-report";
import {
  parseMorningSleepDraft,
  reviewSleepReport,
  withSleepStageTotals,
  type MorningSleepDraft,
  type SleepReportDraft,
} from "./lib/morning-sleep";
import { SleepScoreSummary } from "./sleep-score-summary";
import { SleepReadingSections } from "./sleep-reading-sections";
import {
  DialogFooterButton,
  DialogFooterNavigation,
} from "@/components/dialogs/dialog-footer-navigation";
import { CheckInSubmitButton } from "../check-in-submit-button";
import { sleepReviewCounts } from "./lib/sleep-review-fields";
import { draftSyncLabel } from "@/lib/draft-sync";
import { revision } from "@/lib/shared-drafts";
import {
  useDraftSyncState,
  reviewDraftVersions,
} from "@/providers/draft-sync-status";
import {
  DraftStatus,
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import type { DraftStorageStatus } from "@/lib/journal-drafts";
import fields from "./morning-sleep-fields.module.css";
import checkIn from "../daily-check-in.module.css";
import { SleepReportRecovery } from "./sleep-report-recovery";
import styles from "./sleep-cycle-import.module.css";
import motion from "./sleep-report-review.module.css";

function ReportSyncStatus({ draftKey }: { draftKey: string }) {
  const { store } = useJournalWorkspace();
  const { state } = useDraftSyncState();
  const acknowledged = useWorkspaceSnapshot(
    store,
    (s) =>
      Boolean(s.drafts[draftKey]) &&
      revision(s.drafts[draftKey]) === s.draftBases[draftKey],
  );
  const conflict = state.conflicts.some((item) => item.key === draftKey);
  const phase = acknowledged
    ? "synced"
    : state.status === "synced" || state.status === "conflict"
      ? "pending"
      : state.status;
  return (
    <span className={motion.sync} data-confirmed={!conflict && acknowledged}>
      <span aria-hidden>·</span>
      {conflict ? (
        <button type="button" onClick={() => reviewDraftVersions(draftKey)}>
          Review draft versions
        </button>
      ) : (
        <span role="status">
          {acknowledged ? (
            <CloudCheck aria-hidden />
          ) : (
            <CloudUpload aria-hidden />
          )}
          {draftSyncLabel[phase]}
        </span>
      )}
    </span>
  );
}

export type ReportSource =
  | { retry?: boolean; image: () => Promise<File | null> }
  | { resume: true; retry?: never };
export function SleepReportReview({
  source,
  draftKey,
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
  draftKey: string;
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
  const values = withSleepStageTotals(draft?.values ?? opening);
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
    const converted = reviewSleepReport(opening, result);
    onDraft({ baseline: converted, values: converted });
  };
  if (phase === "error")
    return (
      <SleepReportRecovery
        message={error}
        disabled={disabled}
        onPaste={onPaste}
        onFile={onFile}
        onManual={() => {
          const previous = draft?.values ?? opening;
          const values = previous.importOrigins
            ? previous
            : reviewSleepReport(previous, {});
          onDraft({ baseline: values, values });
          setPhase("review");
        }}
        onBack={onClose}
      />
    );
  if (phase === "review") {
    const validation = parseMorningSleepDraft(values);
    const counts = sleepReviewCounts(values);
    return (
      <div
        className={`${fields.fields} ${checkIn.form} ${motion.reveal}`}
        data-sleep-report-review
      >
        <dl className={motion.counts} aria-label="Report readings">
          {(
            [
              ["filled", "Auto filled"],
              ["derived", "Auto derived"],
              ["manual", "Fill manually"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} data-count={key}>
              <dt>{label}</dt>
              <dd>{counts[key]}</dd>
            </div>
          ))}
        </dl>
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
        <div className={motion.footer} data-form-footer data-sleep-report-footer>
          <CheckInSubmitButton
            label="Apply Readings"
            detail="Night filed"
            data-sleep-apply
            disabled={disabled || !!validation.error || !validation.value}
            onClick={() => onApply(values)}
          />
          <DraftStatus
            hasDraft={!!draft}
            restored={"resume" in source}
            status={storageStatus}
            syncNotice={<ReportSyncStatus draftKey={draftKey} />}
            copy={{
              idle: "Edits also update your morning draft.",
              restored: "Restored draft",
            }}
          />
          <DialogFooterNavigation>
            <div className="flex items-start gap-4">
              <DraftResetTarget hint="Restore the imported readings.">
                <DialogFooterButton
                  icon={RotateCcw}
                  label="Reset edits"
                  onClick={() => edit(baseline)}
                />
              </DraftResetTarget>
              <DialogFooterButton
                icon={Trash2}
                label="Remove review"
                onClick={onDiscard}
              />
            </div>
          </DialogFooterNavigation>
          <p className={`${styles.hint} text-center`}>
            Save Check-In to keep these readings for the day. Removing the
            review keeps your morning draft.
          </p>
        </div>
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
