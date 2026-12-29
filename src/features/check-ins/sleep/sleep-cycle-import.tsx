"use client";

import {
  type ComponentPropsWithoutRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  FolderOpen,
  Import,
  Paperclip,
  type LucideIcon,
} from "lucide-react";
import {
  pastedSleepImage,
  isSleepImagePasteTarget,
  readSleepImageClipboard,
} from "./lib/sleep-image-clipboard";
import { ReportActionArrow } from "../check-in-action";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { ThemedDialog } from "@/components/dialogs/themed-dialog";
import { sleepReviewCounts } from "./lib/sleep-review-fields";
import { SleepReportReview, type ReportSource } from "./sleep-report-review";
import {
  isSleepReportDraft,
  sleepReportDraftKey,
  withSleepStageTotals,
  type SleepReportDraft,
  type MorningSleepDraft,
} from "./lib/morning-sleep";
import { usePersistentDraft } from "@/providers/journal-drafts";
import styles from "./sleep-cycle-import.module.css";
import reviewStyles from "./sleep-report-review.module.css";
import checkInStyles from "../daily-check-in.module.css";
import { SleepReportExample } from "./sleep-report-example";
import { SleepCycleMark, SleepImportIntro } from "./sleep-import-intro";
import { SleepReportDraftCard } from "./sleep-report-draft-card";
import { usePendingSleepImage } from "./use-pending-sleep-image";
import {
  acknowledgeSleepImage,
  getPendingSleepImage,
} from "./lib/shared-sleep-image";

function ReportAction({
  icon: Icon,
  label,
  aside,
  ...props
}: ComponentPropsWithoutRef<"button"> & {
  icon: LucideIcon;
  label: string;
  aside: string;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={styles.importAction}
      {...props}
    >
      <span className={styles.actionFace}>
        <span className={styles.actionMain}>
          <Icon aria-hidden="true" size="1.45em" strokeWidth={2.2} />
          <span className={styles.actionCopy}>
            <strong>{label}</strong>
            <span className={styles.actionDot} aria-hidden="true">
              ·
            </span>
            <small>{aside}</small>
          </span>
        </span>
        <ReportActionArrow />
      </span>
    </button>
  );
}

export function SleepCycleImport({
  day,
  value,
  onChange,
  disabled,
}: {
  day: string;
  value: MorningSleepDraft;
  onChange: (next: MorningSleepDraft) => void;
  disabled: boolean;
}) {
  const id = useId();
  const report = usePersistentDraft<SleepReportDraft>(
    sleepReportDraftKey(day),
    () => ({ values: value, baseline: value }),
    isSleepReportDraft,
  );
  const saved = report.hasDraft ? report.value : undefined;
  const review = saved?.linkedToCheckIn ? { ...saved, values: value } : saved;

  function saveReview(next: SleepReportDraft) {
    const values = withSleepStageTotals(next.values);
    onChange(values);
    report.setValue({ ...next, values, linkedToCheckIn: true });
  }
  const input = useRef<HTMLInputElement>(null);
  const section = useRef<HTMLElement>(null);
  const exampleTrigger = useRef<HTMLElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const picker = useRef<((file: File | null) => void) | null>(null);
  const [source, setSource] = useState<ReportSource | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState("");
  const [exampleOpen, setExampleOpen] = useState(false);
  const counts = source && sleepReviewCounts(withSleepStageTotals(review?.values ?? value));
  const reportLabel = source && "resume" in source ? "Saved Report"
    : source?.pasted ? "Pasted Report" : "Sleep Report";

  function openExample(trigger: HTMLElement) {
    exampleTrigger.current = trigger;
    setExampleOpen(true);
  }

  const exampleLink = {
    type: "button" as const,
    "aria-haspopup": "dialog" as const,
    "aria-expanded": exampleOpen,
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => openExample(event.currentTarget),
  };
  const reportGuide = (
    <a
      href="/examples/sleep-cycle-night.webp"
      className={styles.guideLink}
      aria-haspopup="dialog"
      aria-expanded={exampleOpen}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        openExample(event.currentTarget);
      }}
    >
      See how to copy the full report in 3 steps and under a minute.
    </a>
  );
  const pendingImage = usePendingSleepImage();
  const open = useCallback((request: ReportSource) => {
    if (!request.retry)
      returnFocus.current =
        document.activeElement instanceof HTMLElement &&
        section.current?.contains(document.activeElement)
          ? document.activeElement
          : (section.current?.querySelector("[data-sleep-paste]") ?? null);
    setMessage("");
    setAttempt((id) => id + 1);
    setSource(request);
  }, []);
  const resume = () => open({ resume: true });
  const load = useCallback(
    (file: File, pasted = false) => open({ pasted, image: async () => file }),
    [open],
  );
  function close() {
    picker.current?.(null);
    picker.current = null;
    setSource(null);
  }
  useEffect(() => {
    const field = input.current;
    field?.addEventListener("cancel", close);
    return () => {
      field?.removeEventListener("cancel", close);
      picker.current?.(null);
    };
  }, []);
  function chooseFile() {
    const selected = new Promise<File | null>((resolve) => {
      picker.current = resolve;
    });
    open({ image: () => selected });
    input.current?.click();
  }
  function pasteImage(retry = false) {
    // Request clipboard permission within the tap for Safari. Defer extracting
    // the image and starting the OCR worker until the ring has entered.
    const items = navigator.clipboard?.read
      ? navigator.clipboard.read().catch(() => null)
      : undefined;
    open({
      retry,
      pasted: true,
      image: async () => {
        if (!items)
          throw Error(
            "Use your browser’s Paste command with a copied image, or choose Bring Receipts to open a file.",
          );
        const allowed = await items;
        if (!allowed)
          throw Error(
            "Paste wasn’t allowed. Allow clipboard access or choose a saved report.",
          );
        const file = await readSleepImageClipboard(async () => allowed);
        if (!file)
          throw Error(
            "No image on the clipboard. Copy the full report image from Sleep Cycle and try again.",
          );
        return file;
      },
    });
  }

  useEffect(() => {
    if (!pendingImage || disabled || source !== null || exampleOpen) return;
    let cancelled = false;
    // Receive the external handoff after commit; a replacement/closed form must
    // not consume a newer file or start a duplicate reader during effect replay.
    queueMicrotask(() => {
      if (cancelled || getPendingSleepImage()?.id !== pendingImage.id) return;
      void load(pendingImage.file);
      acknowledgeSleepImage(pendingImage.id);
    });
    return () => {
      cancelled = true;
    };
  }, [pendingImage, disabled, source, exampleOpen, load]);

  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      if (
        disabled ||
        source ||
        exampleOpen ||
        event.defaultPrevented ||
        isSleepImagePasteTarget(event.target)
      )
        return;
      if (
        !section.current ||
        section.current.closest('[inert], [aria-hidden="true"]')
      )
        return;
      const file = pastedSleepImage(event.clipboardData);
      if (!file) return;
      event.preventDefault();
      void load(file, true);
    };
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  }, [disabled, source, exampleOpen, load]);

  return (
    <DialogSubsection
      caption="Import a sleep report"
      detail={
        <span className={styles.brandDetail}>
          <SleepCycleMark size={14} /> Sleep Cycle
        </span>
      }
      headingId={`${id}-heading`}
      description="Import the full night from Sleep Cycle. Review the readings before saving your check-in."
    >
      <section
        ref={section}
        className={styles.import}
        data-sleep-cycle-import
        aria-labelledby={`${id}-heading`}
        onDragOver={(event) => {
          if (
            !exampleOpen &&
            Array.from(event.dataTransfer.items).some(
              (item) => item.kind === "file" && item.type.startsWith("image/"),
            )
          )
            event.preventDefault();
        }}
        onDrop={(event) => {
          const file = pastedSleepImage(event.dataTransfer);
          if (!file) return;
          event.preventDefault();
          if (!disabled && !source && !exampleOpen) void load(file);
        }}
      >
        <input
          ref={input}
          hidden
          type="file"
          accept="image/*"
          aria-label="Choose a saved Sleep Cycle report image"
          data-sleep-report-file
          disabled={disabled}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (picker.current) {
              picker.current(file ?? null);
              picker.current = null;
              if (!file) close();
            } else if (file) load(file);
          }}
        />
        <div className={styles.importActions} role="group" aria-labelledby={`${id}-heading`}>
          <div className={styles.lead}>
            <SleepImportIntro exampleOpen={exampleOpen} onOpenExample={openExample} />
            <div className={styles.draftSpace}>
              {review && (
                <SleepReportDraftCard
                  values={review.values}
                  durable={report.status === "saved"}
                  disabled={disabled || source !== null}
                  onResume={resume}
                />
              )}
            </div>
            <div className={styles.optionHeading}>
              <strong>From your clipboard</strong>
              <span>Quickest way in</span>
            </div>
          </div>
          <div className={styles.option}>
            <ReportAction
              icon={Import}
              label="Paste Report"
              aside="Clipboard"
              disabled={disabled || source !== null}
              onClick={() => pasteImage()}
              data-sleep-paste
            />
            <p className={styles.optionHint}>
              Choose <button {...exampleLink} className={styles.copyImage}>Copy Image</button> in Sleep Cycle’s share menu, then paste it here. {reportGuide}
            </p>
          </div>
          <div className={styles.choiceDivider}>
            <span>
              <FolderOpen aria-hidden="true" /> Already saved it?
            </span>
          </div>
          <div className={styles.option}>
            <div className={styles.optionHeading}>
              <strong>From Photos or Files</strong>
              <span>Same report, saved</span>
            </div>
            <ReportAction
              icon={Paperclip}
              label="Bring Receipts"
              aside="Photos or Files"
              disabled={disabled || source !== null}
              onClick={chooseFile}
              data-sleep-choose
            />
            <p className={styles.optionHint}>
              Choose the full portrait report you saved, with the score, graph
              and tiles visible. {reportGuide}
            </p>
          </div>
        </div>
        {message && (
          <p role="status" className={styles.status}>
            {message}
          </p>
        )}
        <ThemedDialog
          open={source !== null}
          onOpenChange={(next) => {
            if (!next) close();
          }}
          paletteClassName={checkInStyles.checkInDialog}
          surfaceClassName={reviewStyles.sheet}
          title={
            <>Review your sleep report{counts && (
              <span className={reviewStyles.fieldCount}> · {counts.total} Fields</span>
            )}</>
          }
          headerVariant="check-in"
          context={counts && (
            <span className={`${checkInStyles.headerDate} ${reviewStyles.coverage}`}>
              {reportLabel} with <span title="Share of fields read directly">{counts.readPercent}%</span>
              {" / "}{counts.withInferencePercent}% using derived values
              <span className={reviewStyles.summaryDot} aria-hidden="true">·</span>{" "}
              <span className={reviewStyles.filled}>{counts.filled} filled</span> with{" "}
              <span className={reviewStyles.inferred}>{counts.derived} inferred</span> and{" "}
              <span className={reviewStyles.manual}>{counts.manual} needing manual input</span>
              {counts.entered > 0 && ` · ${counts.entered} entered by you`}
              {counts.kept > 0 && ` · ${counts.kept} kept from draft`}
              {counts.waiting > 0 && ` · ${counts.waiting} awaiting readings`}
            </span>
          )}
          returnFocus={returnFocus}
          restoreScroll={false}
          showFooterNavigation={false}
        >
          {source && (
            <SleepReportReview
              key={attempt}
              source={source}
              draftKey={sleepReportDraftKey(day)}
              initial={value}
              draft={review}
              storageStatus={report.status}
              onDraft={saveReview}
              onClose={close}
              onPaste={() => pasteImage(true)}
              onFile={(file) => open({ retry: true, image: async () => file })}
              disabled={disabled}
              onDiscard={() => {
                returnFocus.current =
                  section.current?.querySelector("[data-sleep-paste]") ?? null;
                report.clearDraft();
                close();
              }}
              onApply={(values) => {
                onChange(values);
                returnFocus.current =
                  section.current?.querySelector("[data-sleep-paste]") ?? null;
                report.clearDraft();
                close();
                setMessage(
                  "Report reviewed. Save Check-In to keep it.",
                );
              }}
            />
          )}
        </ThemedDialog>
        <SleepReportExample
          open={exampleOpen}
          onOpenChange={setExampleOpen}
          returnFocus={exampleTrigger}
        />
      </section>
    </DialogSubsection>
  );
}
