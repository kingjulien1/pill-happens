import { SignpostBig } from "lucide-react";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatDay } from "@/lib/domain";
import { FittedGoalSummary, GoalRecapOverview } from "./goal-recap-overview";
import type { DayGoalReading } from "./lib/goal-progress";
import styles from "./day-goals.module.css";

export function GoalCheckInHeader({
  day,
  rows,
  entryCount,
}: {
  day: string;
  rows: DayGoalReading[];
  entryCount: number;
}) {
  const noun = entryCount === 1 ? "entry" : "entries";
  return (
    <header className={styles.recapHeader}>
      <div className={styles.recapTitleRow}>
        <DialogTitle tabIndex={-1} className={styles.recapTitle}>
          Goal Check-In
        </DialogTitle>
        <span className={styles.recapSubtitle}>All goals</span>
        <span className="sr-only">
          {entryCount} {noun} in the day log.
        </span>
        <FittedGoalSummary>
          <span>
            <b>{entryCount}</b> {noun} in the day log
          </span>
          <span>
            <b>{entryCount}</b> day {noun}
          </span>
          <span>
            <b>{entryCount}</b> {noun}
          </span>
        </FittedGoalSummary>
      </div>
      <DialogDescription className={styles.recapIntro}>
        {rows.length
          ? "How your saved intakes compare with your goals for "
          : "Your goal check-in for "}
        <time dateTime={day}>{formatDay(day)}</time>.
      </DialogDescription>
      {rows.length > 0 && (
        <>
          <GoalRecapOverview rows={rows} />
          <p className={styles.readingGuide}>
            Goals are ordered by the share of their daily limit already logged.
            Purple shows the share from unsaved drafts. Open{" "}
            <strong>Details</strong> to see the entries behind a total or follow
            it into goal history.
          </p>
        </>
      )}
      <div className={styles.signpost} aria-hidden="true">
        <SignpostBig />
      </div>
    </header>
  );
}
