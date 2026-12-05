"use client";

import { DialogFooterNavigation } from "./dialog-footer-navigation";

import { useMemo, useRef, type RefObject } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { ReflectionMarkdown } from "@/components/reflection-markdown";
import { SecondaryIntakeButton } from "@/components/secondary-intake-button";
import { JournalDialogSubheading } from "@/components/journal-dialog-subheading";
import { reflectionStats } from "@/lib/reflection-writing";
import { formatDay, type AppData } from "@/lib/domain";
import { JournalCheckIn } from "./journal-check-in";
import { DialogCornerClose } from "./dialog-corner-close";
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={styles.dialog}
        showCloseButton={false}
        initialFocus={heading}
        finalFocus={returnFocus}
        data-reflection-reader
      >
        <header className={styles.header}>
          <div className={styles.heading}>
            <DialogTitle ref={heading} tabIndex={-1} className={styles.title}>
              Your Journal.
            </DialogTitle>
          </div>
          <div className={styles.controls}>
            <DialogClose
              render={<DialogCornerClose />}
              aria-label="Close reading view"
              title="Close reading view"
              data-reader-close
            />
          </div>
          <p className={styles.date}>
            <JournalDialogSubheading
              title={
                <time dateTime={day}>
                  {formatDay(day, { month: undefined, day: undefined })}
                </time>
              }
              detail={formatDay(day, { weekday: undefined, year: "numeric" })}
            />
          </p>
          <DialogDescription className={styles.description}>
            Open Journal Check-In to continue writing on this day’s page.
          </DialogDescription>
          <div className={styles.checkIn}>
            <JournalCheckIn data={data} day={day} onOpenLibrary={() => onOpenChange(false)} />
          </div>
        </header>
        <article className={styles.body} data-reflection-reader-scroll>
          <ReflectionMarkdown value={value} day={day} />
        </article>
        <footer className={styles.footer} data-dialog-fade-footer>
          <div className={styles.stats} aria-label="Reading statistics">
            <span>
              <strong>{stats.words.toLocaleString("en-GB")}</strong>{" "}
              {stats.words === 1 ? "word" : "words"}
            </span>
            <span>
              {stats.readingMinutes ? `~${stats.readingMinutes}` : "0"} min read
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
      </DialogContent>
    </Dialog>
  );
}
