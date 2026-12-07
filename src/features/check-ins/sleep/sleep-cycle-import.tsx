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
  ArrowUpRight,
  BookOpenText,
  ScanLine,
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
import { Button } from "@/components/ui/button";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { ThemedDialog } from "@/components/dialogs/themed-dialog";
import { SleepReportReview, type ReportSource } from "./sleep-report-review";
import {
  isSleepReportDraft,
  type SleepReportDraft,
  type MorningSleepDraft,
} from "./lib/morning-sleep";
import { usePersistentDraft } from "@/providers/journal-drafts";
import styles from "./sleep-cycle-import.module.css";
import reviewStyles from "./sleep-report-review.module.css";
import checkInStyles from "../daily-check-in.module.css";
import { SleepCycleExportHelp } from "./sleep-cycle-export-help";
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
        <ArrowUpRight className={styles.actionArrow} aria-hidden="true" />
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
    `sleep-report:${day}`,
    () => ({ values: value, baseline: value }),
    isSleepReportDraft,
  );
  const saved = report.hasDraft ? report.value : undefined;
  const input = useRef<HTMLInputElement>(null);
  const section = useRef<HTMLElement>(null);
  const helpButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const picker = useRef<((file: File | null) => void) | null>(null);
  const [source, setSource] = useState<ReportSource | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState("");
  const [exportHelpOpen, setExportHelpOpen] = useState(false);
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
    (file: File) => open({ image: async () => file }),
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
    if (!pendingImage || disabled || source !== null || exportHelpOpen) return;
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
  }, [pendingImage, disabled, source, exportHelpOpen, load]);

  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      if (
        disabled ||
        source ||
        exportHelpOpen ||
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
      void load(file);
    };
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  }, [disabled, source, exportHelpOpen, load]);

  return (
    <DialogSubsection
      caption="Import a sleep report"
      detail="Sleep Cycle"
      headingId={`${id}-heading`}
      description="Share the full night from Sleep Cycle, then review and edit the readings before applying them."
    >
      <section
        ref={section}
        className={styles.import}
        data-sleep-cycle-import
        aria-labelledby={`${id}-heading`}
        onDragOver={(event) => {
          if (
            !exportHelpOpen &&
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
          if (!disabled && !source && !exportHelpOpen) void load(file);
        }}
      >
        <div className={styles.notice}>
          <span className={styles.noticeIcon}>
            <ScanLine aria-hidden="true" />
          </span>
          <div>
            <div className={styles.noticeHeading}>
              <strong>A clearer read</strong>
              <Button
                ref={helpButton}
                type="button"
                variant="ghost"
                size="icon"
                className={styles.headingHelp}
                onClick={() => setExportHelpOpen(true)}
                aria-label="How to export the full report"
                aria-haspopup="dialog"
                aria-expanded={exportHelpOpen}
                title="How to export the full report"
                data-sleep-export-help
              >
                <span className={styles.helpShell} aria-hidden="true">
                  <span className={styles.helpFace}>
                    <BookOpenText className={styles.helpIcon} />
                  </span>
                </span>
              </Button>
            </div>
            <p>
              Use the full portrait report, including the score and all tiles.
              Check any missing or uncertain readings before applying; your
              review draft can be resumed later.
            </p>
          </div>
        </div>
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
        <div
          className={styles.importActions}
          role="group"
          aria-labelledby={`${id}-heading`}
        >
          <div className={styles.option}>
            <div className={styles.optionHeading}>
              <strong>From your clipboard</strong>
              <span>Quickest way in</span>
            </div>
            <ReportAction
              icon={Import}
              label="Paste Report"
              aside="Clipboard"
              disabled={disabled || source !== null}
              onClick={() => pasteImage()}
              data-sleep-paste
            />
            <p className={styles.optionHint}>
              Choose <strong>Copy Image</strong> in Sleep Cycle’s share menu,
              then paste it here.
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
              and tiles visible.
            </p>
          </div>
        </div>
        {saved && (
          <SleepReportDraftCard
            day={day}
            values={saved.values}
            durable={report.status === "saved"}
            disabled={disabled || source !== null}
            onResume={resume}
          />
        )}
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
          title="Review your sleep report"
          headerVariant="check-in"
          context="Morning check-in"
          contextDetail="Sleep Cycle"
          description="Check the times and readings from your report. Apply the values you want to keep in this morning’s draft."
          returnFocus={returnFocus}
          restoreScroll={false}
          showFooterNavigation={false}
        >
          {source && (
            <SleepReportReview
              key={attempt}
              source={source}
              initial={value}
              draft={saved}
              storageStatus={report.status}
              onDraft={report.setValue}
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
                  "Report applied to your draft. Save Check-In to keep it.",
                );
              }}
            />
          )}
        </ThemedDialog>
        <SleepCycleExportHelp
          open={exportHelpOpen}
          onOpenChange={setExportHelpOpen}
          returnFocus={helpButton}
        />
      </section>
    </DialogSubsection>
  );
}
