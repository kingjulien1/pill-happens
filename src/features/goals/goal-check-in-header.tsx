import { useLayoutEffect, useRef } from "react";
import { Rocket } from "lucide-react";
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
  const dividerRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const divider = dividerRef.current;
    const scroller = divider?.closest<HTMLElement>("[data-dialog-scroll]");
    const surface = scroller?.closest<HTMLElement>("[data-dialog-surface]");
    if (!divider || !scroller || !surface) return;

    const update = () => {
      // The drawer can scale as it opens. Convert viewport distance back
      // to layout pixels and use the inside edge of its top border.
      const bounds = surface.getBoundingClientRect();
      if (!bounds.height || !surface.offsetHeight) return;
      const rocket = divider.getBoundingClientRect();
      const depth = (rocket.top + rocket.height / 2 - bounds.top)
        * surface.offsetHeight / bounds.height - surface.clientTop;
      surface.style.setProperty(
        "--goal-fade-height",
        Math.max(0, depth) + "px",
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    if (divider.parentElement) observer.observe(divider.parentElement);
    scroller.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", update);
      surface.style.removeProperty("--goal-fade-height");
    };
  }, []);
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
            <b>{entryCount}</b> {entryCount === 1 ? "intake" : "intakes"}
          </span>
          <span>
            <b>{entryCount}</b> {entryCount === 1 ? "log" : "logs"}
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
      <div ref={dividerRef} className={styles.dividerRocket} aria-hidden="true">
        <Rocket />
      </div>
    </header>
  );
}
