"use client";

import {
  Select,
  SelectTrigger,
  SelectItem,
  SelectContent,
} from "@/components/ui/select";
import { JournalWritingDesk } from "./journal-writing-desk";
import { JournalPageFiles } from "./journal-page-files";
import { JournalCheckInFooter } from "./journal-check-in-footer";
import desk from "./journal-desk.module.css";
import { JournalReviewPanel } from "./journal-review-panel";
import { useId, useMemo, useRef, useState, type RefObject } from "react";
import { BookOpenText, Feather, CloudCheck } from "lucide-react";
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
import { dailyJournalPages } from "./lib/daily-journal";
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
  const trigger = useRef<HTMLButtonElement>(null);
  const writingTrigger = useRef<HTMLButtonElement>(null);
  const writerReturn = useRef<HTMLButtonElement>(null);
  const jumpTarget = useRef<HTMLElement | null>(null);
  const id = useId();
  const { busy, now, notificationScope } = useJournal();
  const isToday = !!now && day === dayKey(now, data.settings.timezone);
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
        headerIcon={<BookOpenText aria-hidden />}
        contextDetail={
          <Select
            value={null}
            onOpenChange={(v) => {
              if (v) jumpTarget.current = null;
            }}
            onValueChange={(target: string | null) => {
              if (target)
                jumpTarget.current = document.getElementById(id + target);
            }}
          >
            <SelectTrigger
              size="sm"
              className={desk.jump}
              aria-label="Jump to section"
            >
              Jump to section
            </SelectTrigger>
            <SelectContent
              alignItemWithTrigger={false}
              finalFocus={() => {
                const target = jumpTarget.current;
                if (!target) return true;
                target.tabIndex = -1;
                target.scrollIntoView({ block: "start" });
                return target;
              }}
            >
              {[
                ["review", "Writing review"],
                ["activity", "Writing in motion"],
                ["files", "Page files"],
                ["checkins", "Check-ins"],
              ].map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        headerSeparator
        showFooterNavigation={false}
        description="Write, review and keep a copy of this day’s page."
        paletteClassName={themed.goalPalette}
        context={formatDay(day, {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
      >
        <div
          className={styles.body}
          data-journal-sections
          data-journal-day-surface={day}
        >
          {open && (
            <JournalWritingDesk
              key={notificationScope + day}
              scope={notificationScope}
              day={day}
              note={writing.note}
              stats={stats}
              disabled={busy}
              onAppend={writing.setNote}
            >
              <ReflectionDialog
                {...writerProps}
                launcherRef={writingTrigger}
                returnTo={writerReturn}
                open={writingOpen}
                onOpenChange={setWritingOpen}
                launcher={
                  <SecondaryIntakeButton
                    ref={writingTrigger}
                    onClick={(e) => {
                      writerReturn.current = e.currentTarget;
                    }}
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
            </JournalWritingDesk>
          )}
          {open && (
            <CheckInSection
              headingId={id + "review"}
              caption="Writing review"
              detail={<span className={desk.headerValue}>Proofreading</span>}
            >
              <JournalReviewPanel
                key={notificationScope + day}
                scope={notificationScope}
                day={day}
                note={writing.note}
                onApply={writing.setNote}
                onWrite={(opener) => {
                  writerReturn.current = opener;
                  setWritingOpen(true);
                }}
                disabled={busy}
              />
            </CheckInSection>
          )}
          {open && (
            <JournalWritingActivity
              headingId={id + "activity"}
              day={day}
              pages={pages}
              pageStats={stats}
              isToday={isToday}
            />
          )}
          {open && (
            <JournalPageFiles
              headingId={id + "files"}
              key={day}
              day={day}
              note={writing.note}
              disabled={busy}
              onAppend={writing.setNote}
            />
          )}
          {open && (
            <JournalCheckInFooter
              id={id + "checkins"}
              day={day}
              data={data}
              busy={busy}
              now={now}
              onClose={() => setOpen(false)}
            />
          )}
        </div>
      </ThemedDialog>
    </>
  );
}
