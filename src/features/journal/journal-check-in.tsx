"use client";

import { JournalBookend } from "./journal-bookend";
import { JournalDayBrief } from "./journal-day-brief";
import { JournalReviewPanel } from "./journal-review-panel";
import { useId, useMemo, useRef, useState, type RefObject } from "react";
import {
  BookOpenText,
  Download,
  FileUp,
  Feather,
  CloudCheck,
} from "lucide-react";
import { CheckInSection } from "@/components/dialogs/dialog-subsection";
import { CheckInTrigger } from "@/components/buttons/check-in-trigger";
import { JournalWritingActivity } from "./journal-writing-activity";
import { ThemedDialog } from "@/components/dialogs/themed-dialog";
import themed from "@/components/dialogs/themed-dialog.module.css";
import { SecondaryIntakeButton } from "@/components/buttons/secondary-intake-button";
import { intakeLaunchFace } from "@/lib/design/today-control-paint";
import { ReflectionDialog } from "./reflection-dialog";
import { useDailyWriting } from "./use-daily-writing";
import { JournalWritingStatus } from "./journal-writing-status";
import { useReflectionSave } from "./use-reflection-save";
import { useJournal } from "@/providers/journal-provider";
import {
  dailyJournalPages,
  DAILY_JOURNAL_MAX_LENGTH,
} from "./lib/daily-journal";
import { reflectionStats } from "./lib/reflection-writing";
import { dayKey, formatDay, type AppData } from "@/lib/domain";
import styles from "./journal-check-in.module.css";

export function JournalCheckIn({
  data,
  day,
  libraryDialog,
}: {
  data: AppData;
  day: string;
  libraryDialog?: {
    open: boolean;
    directWriterActive: boolean;
    directWriterOpen: boolean;
    writerOpener: RefObject<HTMLButtonElement | null>;
    closeWriter: () => void;
    writerClosed: () => void;
    onOpenChange: (open: boolean) => void;
    onClosed: () => void;
    returnFocus: () => HTMLElement | null;
  };
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = libraryDialog?.open ?? internalOpen;
  const setOpen = libraryDialog?.onOpenChange ?? setInternalOpen;
  const [writingOpen, setWritingOpen] = useState(false);
  const [importText, setImportText] = useState<string | null>(null);
  const [importError, setImportError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const writingTrigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const { busy, now } = useJournal();
  const isToday = !!now && day === dayKey(now, data.settings.timezone);
  const pageLabel = "Your writing";
  const writing = useDailyWriting(day, data.dailyCheckIns);
  const save = useReflectionSave({
    day,
    period: "morning",
    note: writing.note,
    checkIn: writing.page,
    baseUpdatedAt: writing.baseUpdatedAt,
    acknowledge: writing.acknowledge,
    disabled: busy,
  });
  const stats = useMemo(() => reflectionStats(writing.note), [writing.note]);
  const synced =
    save.controls.status === "saved" &&
    Boolean(writing.note.trim()) &&
    Boolean(save.controls.lastSavedAt);
  const statusId = `${id}-writing-status`;
  const pages = useMemo(
    () => dailyJournalPages(data.dailyCheckIns),
    [data.dailyCheckIns],
  );
  const exportPage = () => {
    const url = URL.createObjectURL(
      new Blob([writing.note], { type: "text/markdown;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `journal-${day}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const importFile = async (selected?: File) => {
    if (!selected) return;
    setImportError("");
    setImportText(null);
    if (selected.size > DAILY_JOURNAL_MAX_LENGTH * 4) {
      setImportError("This file is too large for a daily page.");
      return;
    }
    try {
      const text = await selected.text();
      if (text.length > DAILY_JOURNAL_MAX_LENGTH)
        throw new Error("This file is too large for a daily page.");
      setImportText(text);
    } catch (error) {
      setImportError(
        error instanceof Error ? error.message : "The file could not be read.",
      );
    }
  };
  const writerProps = {
    id: `${id}-writing`,
    value: writing.note,
    onChange: writing.setNote,
    disabled: busy,
    day,
    period: "morning" as const,
    savedAt: writing.page?.updatedAt,
    saving: save.controls,
    stats,
  };
  return (
    <>
      <CheckInTrigger
        kind="journal"
        ref={trigger}
        className={styles.triggerSpacing}
        icon={BookOpenText}
        label="Open Journal Check-In"
        summary={
          stats.words
            ? `${stats.words} ${stats.words === 1 ? "word" : "words"} ${isToday ? "today" : "on this day"}`
            : "Your page awaits"
        }
        open={open}
        onOpen={() => setOpen(true)}
      />
      {libraryDialog?.directWriterActive && !open && (
        <ReflectionDialog
          {...writerProps}
          launcher={null}
          launcherRef={libraryDialog.writerOpener}
          open={libraryDialog.directWriterOpen}
          onOpenChange={(next) => {
            if (!next) libraryDialog.closeWriter();
          }}
          onClosed={libraryDialog.writerClosed}
        />
      )}
      <ThemedDialog
        open={open}
        onOpenChange={setOpen}
        onOpenChangeComplete={(next) => {
          if (!next) libraryDialog?.onClosed();
        }}
        returnFocus={() => libraryDialog?.returnFocus() ?? trigger.current}
        headerVariant="intake"
        surfaceClassName={styles.journalSurface}
        title="Journal Check-In"
        paletteClassName={themed.goalPalette}
        context={formatDay(day, {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
      >
        <div className={styles.body} data-journal-sections data-journal-day-surface={day}>
          {open && <JournalBookend day={day} period="morning" />}
          <CheckInSection
            caption={pageLabel}
            detail={`${stats.words} ${stats.words === 1 ? "word" : "words"} · ${stats.paragraphs} ${stats.paragraphs === 1 ? "paragraph" : "paragraphs"}`}
            description="One page for the whole tracking day."
          >
            <div className={`${styles.panel} ${styles.writingPanel}`}>
              <div className={styles.folioDate}>
                <Feather size={16} aria-hidden="true" />
                {formatDay(day, { weekday: "long", month: "long" })}
              </div>
              <p className={styles.excerpt}>
                {stats.excerpt ||
                  "What is one small thing you want to remember about this day?"}
              </p>
              <ReflectionDialog
                {...writerProps}
                launcherRef={writingTrigger}
                open={writingOpen}
                onOpenChange={setWritingOpen}
                launcher={
                  <SecondaryIntakeButton
                    ref={writingTrigger}
                    className={styles.writingButton}
                    aria-describedby={statusId}
                    face={intakeLaunchFace(data.medications)}
                    leadingIcon={<Feather size={19.4} strokeWidth={2.6} />}
                    backdrop={
                      synced && (
                        <span className={styles.syncedSeal} aria-hidden="true">
                          <CloudCheck />
                        </span>
                      )
                    }
                  >
                    {stats.words ? "Keep Writing" : "Start Writing"}
                  </SecondaryIntakeButton>
                }
              />
              <JournalWritingStatus
                id={statusId}
                controls={save.controls}
                synced={synced}
                timezone={data.settings.timezone}
              />
            </div>
          </CheckInSection>
          {open && <JournalBookend day={day} period="evening" />}
          <CheckInSection caption="Day in brief">
            <JournalDayBrief key={day} day={day} note={writing.note} />
          </CheckInSection>
          {open && (
            <CheckInSection caption="Writing review">
              <JournalReviewPanel
                key={day}
                day={day}
                note={writing.note}
                onApply={writing.setNote}
                onWrite={() => writingTrigger.current?.click()}
                disabled={busy}
              />
            </CheckInSection>
          )}
          {open && (
            <JournalWritingActivity
              day={day}
              pages={pages}
              pageStats={stats}
              isToday={isToday}
            />
          )}
          <CheckInSection
            caption="Page files"
            detail={day}
            description="Bring writing into this day or download a copy for another editor."
          >
            <div className={styles.filePanel}>
              <div className={styles.fileRow}>
                <Download aria-hidden="true" />
                <div>
                  <strong>Download Markdown</strong>
                  <p>
                    Keep this page’s text, headings and links in journal-{day}
                    .md.
                  </p>
                  <button
                    disabled={!writing.note.trim()}
                    type="button"
                    onClick={exportPage}
                  >
                    Export page
                  </button>
                </div>
              </div>
              <div className={styles.fileRow}>
                <FileUp aria-hidden="true" />
                <div>
                  <strong>Append a text file</strong>
                  <p>
                    Choose a .txt or .md file. Preview it before adding it below
                    your writing.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => file.current?.click()}
                  >
                    Choose file
                  </button>
                </div>
              </div>
              <input
                ref={file}
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                hidden
                onChange={(event) => {
                  void importFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              {importError && <p role="alert">{importError}</p>}
              {importText !== null && (
                <div className={styles.import}>
                  <strong>Import preview</strong>
                  <pre className={styles.suggestion}>{importText}</pre>
                  <p>
                    {importText.length.toLocaleString()} characters ·{" "}
                    {Math.max(
                      0,
                      DAILY_JOURNAL_MAX_LENGTH -
                        writing.note.length -
                        (writing.note ? 2 : 0),
                    ).toLocaleString()}{" "}
                    available
                  </p>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      disabled={
                        busy ||
                        !importText.trim() ||
                        [writing.note, importText].filter(Boolean).join("\n\n")
                          .length > DAILY_JOURNAL_MAX_LENGTH
                      }
                      onClick={() => {
                        writing.setNote(
                          [writing.note, importText]
                            .filter(Boolean)
                            .join("\n\n"),
                        );
                        setImportText(null);
                      }}
                    >
                      Append to page
                    </button>
                    <button type="button" onClick={() => setImportText(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </CheckInSection>
        </div>
      </ThemedDialog>
    </>
  );
}
