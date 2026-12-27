import { useLayoutEffect, useRef } from "react";
import { DialogDivider } from "@/components/dialogs/dialog-divider";
import { Rocket } from "lucide-react";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatDay } from "@/lib/domain";
import { GoalRecapOverview } from "./goal-recap-overview";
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
  return (
    <header className={styles.recapHeader}>
      <div className={styles.recapTitleRow}>
        <DialogTitle tabIndex={-1} className={styles.recapTitle}>
          Goal Check-In
        </DialogTitle>
        <span className={styles.recapSubtitle}><b>{entryCount}</b> {entryCount === 1 ? "Intake" : "Intakes"}</span>
      </div>
      <DialogDescription className={styles.recapIntro}>
        {rows.length
          ? "See how your saved intakes compare with each daily goal for "
          : "Your goal check-in for "}
        <time dateTime={day}>{formatDay(day)}</time>.{" "}{rows.length ? "One intake can count toward several goals, so the overview counts each goal once." : "Create a goal to compare this day’s saved entries with a daily limit."}
      </DialogDescription>
      {rows.length > 0 && (
        <>
          <GoalRecapOverview rows={rows} />
          <p className={styles.readingGuide}>
            Cards are sorted by the percentage of the daily limit already logged.
            Drafts appear in purple and count toward the saved total only after you log them.
            Open <strong>Details</strong> to check which entries contributed or view the goal’s history.
          </p>
        </>
      )}
      <DialogDivider ref={dividerRef} icon={Rocket} />
    </header>
  );
}
