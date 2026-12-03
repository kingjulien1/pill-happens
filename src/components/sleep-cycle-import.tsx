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
  BookOpenCheck,
  BookOpenText,
  ChevronRight,
  FolderOpen,
  FileClock,
  CornerDownRight,
  Import,
  Paperclip,
  type LucideIcon,
} from "lucide-react";
import {
  pastedSleepImage,
  isSleepImagePasteTarget,
  readSleepImageClipboard,
} from "@/lib/sleep-image-clipboard";
import { Button } from "./ui/button";
import { ResponsiveModal } from "./responsive-modal";
import { SleepReportReview, type ReportSource } from "./sleep-report-review";
import {
  isSleepReportDraft,
  type SleepReportDraft,
  type MorningSleepDraft,
} from "@/lib/morning-sleep";
import { usePersistentDraft } from "./journal-drafts";
import styles from "./sleep-cycle-import.module.css";
import reviewStyles from "./sleep-report-review.module.css";
import dialogStyles from "./responsive-modal.module.css";
import { DialogSubsection } from "./check-in-section";
import { JournalDialogSubheading } from "./journal-dialog-subheading";
import { SleepCycleExportHelp } from "./sleep-cycle-export-help";
import { usePendingSleepImage } from "./use-pending-sleep-image";
import {
  acknowledgeSleepImage,
  getPendingSleepImage,
} from "@/lib/shared-sleep-image";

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
    <button type="button" className={styles.importAction} {...props}>
      <span className={styles.actionFace}>
        <span className={styles.actionContent}>
          <Icon
            size={20.6}
            strokeWidth={2.3}
            className={styles.actionIcon}
            aria-hidden="true"
          />
          <span className={`intake-primary-copy ${styles.actionCopy}`}>
            <strong>{label}</strong>
            <span className="intake-primary-dot" aria-hidden="true">
              ·
            </span>
            <span className="intake-primary-aside">{aside}</span>
          </span>
        </span>
        <ArrowUpRight
          size={22}
          strokeWidth={2.3}
          className={styles.actionArrow}
          aria-hidden="true"
        />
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
      <hr className={styles.separator} />
      <DialogSubsection
        customHeader={
          <div className={styles.heading}>
            <div>
              <div className={styles.headingRow}>
                <h3 id={`${id}-heading`} className={dialogStyles.title}>
                  Let the Report Talk.
                </h3>
                <Button
                  ref={helpButton}
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={styles.headingHelp}
                  onClick={() => setExportHelpOpen(true)}
                  aria-label="How to import a Sleep Cycle report"
                  aria-haspopup="dialog"
                  aria-expanded={exportHelpOpen}
                  title="How to export the right report image"
                  data-sleep-export-help
                >
                  <BookOpenText
                    size={19}
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                </Button>
              </div>
              <div className={dialogStyles.context}>
                <JournalDialogSubheading
                  title="Rest, Allegedly"
                  detail="Resurrection Pending"
                />
              </div>
            </div>
            <p
              className={`${dialogStyles.description} text-balance md:text-wrap`}
              data-sleep-import-description
            >
              One night, one complete image. Paste the report straight from
              Sleep Cycle or choose a saved copy. Check the readings, then apply
              them to this draft—the graph can testify, but you get the final
              word.
            </p>
          </div>
        }
      >
        <div className={styles.subsectionContent}>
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
          <div className={styles.actionPanel}>
            <div
              className={styles.importActions}
              role="group"
              aria-label="Bring in a Sleep Cycle report"
            >
              <section
                className={styles.actionSection}
                data-sleep-import-method="paste"
                aria-labelledby={`${id}-paste-heading`}
              >
                <div className={styles.actionHeading}>
                  <h4 id={`${id}-paste-heading`}>From your clipboard</h4>
                  <span>Quickest way in</span>
                </div>
                <div className={saved ? styles.pasteWithDraft : undefined}>
                  {saved && (
                    <button
                      className={styles.draftShortcut}
                      type="button"
                      onClick={resume}
                      disabled={disabled || source !== null}
                      aria-label="Reopen saved report draft"
                      title="Reopen saved report draft"
                      aria-haspopup="dialog"
                    >
                      <FileClock aria-hidden="true" size={21} />
                    </button>
                  )}
                  <ReportAction
                    icon={Import}
                    label="Paste Report"
                    aside="Peak Effort"
                    disabled={disabled || source !== null}
                    onClick={() => void pasteImage()}
                    aria-label="Paste Report: read a copied Sleep Cycle image"
                    aria-describedby={`${id}-paste-description`}
                    data-sleep-paste
                  />
                </div>
                <p
                  id={`${id}-paste-description`}
                  className={styles.actionDetail}
                >
                  Choose <strong>Copy Image</strong> in Sleep Cycle’s share
                  menu, then paste it here. No file hunting required.
                </p>
              </section>
              {saved && (
                <section
                  className={styles.savedReport}
                  aria-labelledby={`${id}-draft-heading`}
                >
                  <div className={styles.actionHeading}>
                    <h4 id={`${id}-draft-heading`}>Report</h4>
                    <span>
                      {report.status === "saved" ? "On this device" : "This visit"}
                    </span>
                  </div>
                  <button
                    className={styles.resumeButton}
                    type="button"
                    onClick={resume}
                    disabled={disabled || source !== null}
                    aria-haspopup="dialog"
                    aria-describedby={`${id}-resume-description`}
                  >
                    <BookOpenCheck aria-hidden="true" />
                    <span className={styles.resumeCopy}>
                      <strong>Resume review</strong>
                      <span>
                        {saved.values.lightsOut && saved.values.gotUp
                          ? `${saved.values.lightsOut} → ${saved.values.gotUp}`
                          : "Sleep Cycle"}
                      </span>
                    </span>
                    <ChevronRight size={17} aria-hidden="true" />
                  </button>
                  <p id={`${id}-resume-description`}>
                    <CornerDownRight aria-hidden="true" />
                    Pick up where you left off. Applying adds these readings to
                    your morning check-in. Importing another report replaces this draft.
                  </p>
                </section>
              )}
              <div className={styles.actionTransition}>
                <FolderOpen size={12} aria-hidden="true" />
                <span>Already saved it?</span>
              </div>
              <section
                className={styles.actionSection}
                data-sleep-import-method="file"
                aria-labelledby={`${id}-choose-heading`}
              >
                <div className={styles.actionHeading}>
                  <h4 id={`${id}-choose-heading`}>From Photos or Files</h4>
                  <span>Same report, saved</span>
                </div>
                <ReportAction
                  icon={Paperclip}
                  label="Bring Receipts"
                  aside="Snooze Snitch"
                  disabled={disabled || source !== null}
                  onClick={chooseFile}
                  aria-label="Bring Receipts: choose a saved report image"
                  aria-describedby={`${id}-choose-description`}
                  data-sleep-choose
                />
                <p
                  id={`${id}-choose-description`}
                  className={styles.actionDetail}
                >
                  Choose the full portrait report you saved. Keep the score,
                  graph and all the tiles in the picture.
                </p>
              </section>
            </div>
          </div>
          {message && (
            <p role="status" className={styles.status}>
              {message}
            </p>
          )}
        </div>
      </DialogSubsection>
      <ResponsiveModal
        open={source !== null}
        onOpenChange={(next) => {
          if (!next) close();
        }}
        surfaceClassName={reviewStyles.sheet}
        title="Review your sleep report"
        headerVariant="check-in"
        context={
          <JournalDialogSubheading
            title="Morning check-in"
            detail="Sleep Cycle"
          />
        }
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
      </ResponsiveModal>
      <SleepCycleExportHelp
        open={exportHelpOpen}
        onOpenChange={setExportHelpOpen}
        returnFocus={helpButton}
      />
    </section>
  );
}
