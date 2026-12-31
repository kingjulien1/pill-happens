"use client";

import { JournalBookend } from "./journal-bookend";
import { DialogFooterNavigation } from "@/components/dialogs/dialog-footer-navigation";

import { useMemo, useRef, type RefObject } from "react";
import { ResponsiveDialog, ResponsiveDialogSurface } from "@/components/dialogs/responsive-dialog";
import { ResponsiveDialogHeader } from "@/components/dialogs/responsive-dialog-header";
import { ReflectionMarkdown } from "./reflection-markdown";
import { SecondaryIntakeButton } from "@/components/buttons/secondary-intake-button";
import { reflectionStats } from "./lib/reflection-writing";
import { formatDay, type AppData } from "@/lib/domain";
import { JournalCheckIn } from "./journal-check-in";
import styles from "./reflection-reader-dialog.module.css";

export function ReflectionReaderDialog({
  open,
  onOpenChange,
  value,
  day,
  data,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string;
  day: string;
  data: AppData;
  returnFocus?: RefObject<HTMLElement | null> | (() => HTMLElement | null);
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const stats = useMemo(() => reflectionStats(value), [value]);
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogSurface
        className={styles.dialog}
        closeLabel="Close reading view"
        initialFocus={heading}
        finalFocus={returnFocus}
        data-reflection-reader
      >
        <div data-dialog-scroll className={styles.scroll}>
          <div className={styles.header}>
            <ResponsiveDialogHeader
              title="Your Journal."
              titleRef={heading}
              context={
                <time dateTime={day}>
                  {formatDay(day, { month: undefined, day: undefined })}
                </time>
              }
              detail={formatDay(day, { weekday: undefined, year: "numeric" })}
              description="Open Journal Check-In to continue writing on this day’s page."
            />
            <div className={styles.checkIn}>
              <JournalCheckIn
                data={data}
                day={day}
              />
            </div>
          </div>
          <article className={styles.body} data-reflection-reader-scroll data-journal-day-surface={day}>
            <JournalBookend day={day} period="morning" />
            <ReflectionMarkdown value={value} day={day} />
            <JournalBookend day={day} period="evening" />
          </article>
          <footer className={styles.footer} data-dialog-fade-footer>
            <div className={styles.stats} aria-label="Reading statistics">
              <span>
                <strong>{stats.words.toLocaleString("en-GB")}</strong>{" "}
                {stats.words === 1 ? "word" : "words"}
              </span>
              <span>
                {stats.readingMinutes ? `~${stats.readingMinutes}` : "0"} min
                read
              </span>
            </div>
            <SecondaryIntakeButton
              type="button"
              onClick={() => onOpenChange(false)}
            >
              Done Reading
            </SecondaryIntakeButton>
            <DialogFooterNavigation />
          </footer>
        </div>
      </ResponsiveDialogSurface>
    </ResponsiveDialog>
  );
}
