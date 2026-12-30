"use client";

import { useId, useMemo, useState } from "react";
import { Target } from "lucide-react";
import { formatDay, formatDose, type AppData } from "@/lib/domain";
import { goalLimit, goalUnit, unitLabel } from "./lib/goal-target";
import {
  goalDayReadings,
  goalDaySummary,
  seriesSubject,
  type DayGoalReading,
} from "./lib/goal-progress";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { getMedicationOutlineIcon } from "@/features/medications/lib/medication-appearance";
import { MedicationGlyph } from "@/features/medications/medication-icon";
import { MedicationCategoryGlyph } from "@/features/medications/medication-category-glyph";
import { GoalOrbit } from "./goal-orbit";
import { CheckInTrigger } from "@/components/buttons/check-in-trigger";
import { GoalSubjectDetail } from "./medication-goal-detail";
import {
  ResponsiveDialog,
  ResponsiveDialogSurface,
} from "@/components/dialogs/responsive-dialog";
import themedStyles from "@/components/dialogs/themed-dialog.module.css";
import modalStyles from "@/components/dialogs/responsive-modal.module.css";
import styles from "./day-goals.module.css";

import { GoalRecap } from "./goal-recap";
export { GoalRecap } from "./goal-recap";
export { GoalMeter } from "./goal-meter";

function subjectGoalHeader(rows: DayGoalReading[]) {
  const compared = rows.map(({ goal, amount }) => {
    const limit = goalLimit(goal);
    const unit = goalUnit(goal);
    return amount === null
      ? `Goal: ${formatDose(limit)} ${unitLabel(unit, limit)}`
      : `${formatDose(amount)} of ${formatDose(limit)} ${unitLabel(unit, limit)}`;
  });
  const first = rows[0];
  const difference = Number(
    ((first.amount ?? 0) - goalLimit(first.goal)).toFixed(8),
  );
  let summary = "Each total reflects saved entries for this day.";
  if (first.amount === null)
    summary = "No intake has been logged for this day.";
  else if (rows.length === 1) {
    summary =
      difference === 0
        ? "Your saved total matches your daily goal."
        : `Your saved total is ${formatDose(Math.abs(difference))} ${unitLabel(goalUnit(first.goal), Math.abs(difference))} ${difference > 0 ? "above" : "below"} your daily goal.`;
  }
  return {
    detail: compared.join(" · "),
    description:
      summary +
      " Saving your draft updates the total. Choose a chart day to compare its total and goal.",
  };
}

type GoalCheckInProps = {
  data: AppData;
  day: string;
  onNavigateAway?: () => void;
};

export function GoalCheckIn({
  hideWhenEmpty,
  ...props
}: GoalCheckInProps & { hideWhenEmpty?: boolean }) {
  const rows = goalDayReadings(props.data, props.day);
  if (hideWhenEmpty && !rows.length) return null;
  return <GoalCheckInDialog {...props} rows={rows} />;
}

export function SubjectGoalCheckIn({
  data,
  day,
  subject,
  onNavigateAway,
}: GoalCheckInProps & { subject: string }) {
  const rows = useMemo(
    () =>
      goalDayReadings(data, day).filter(
        (row) => seriesSubject(row.key) === subject,
      ),
    [data, day, subject],
  );
  if (!rows.length) return null;
  return (
    <GoalCheckInDialog
      data={data}
      day={day}
      rows={rows}
      target={rows[0]}
      onNavigateAway={onNavigateAway}
    />
  );
}

function GoalCheckInDialog({
  data,
  day,
  onNavigateAway,
  rows,
  target,
}: GoalCheckInProps & {
  rows: DayGoalReading[];
  target?: DayGoalReading;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const paint = journalDashboardPaint(data.medications);
  const trigger = (
    <CheckInTrigger
      kind="goal"
      id={id}
      icon={Target}
      label="Open Goal Check-In"
      summary={
        target ? target.name : goalDaySummary(rows).label || "View goals"
      }
      summaryIcon={
        target &&
        (target.goal.category ? (
          <MedicationCategoryGlyph category={target.goal.category} outline />
        ) : (
          <MedicationGlyph
            icon={getMedicationOutlineIcon(target.medication?.icon)}
          />
        ))
      }
      open={open}
      onOpen={() => setOpen(true)}
    />
  );
  function navigateAway() {
    setOpen(false);
    onNavigateAway?.();
  }
  if (!target) {
    return (
      <>
        {trigger}
        <ResponsiveDialog open={open} onOpenChange={setOpen}>
          <ResponsiveDialogSurface
            className={`${modalStyles.surface} ${modalStyles.checkInSurface} ${themedStyles.themed} ${styles.dialog} ${styles.allGoals} ${themedStyles.goalPalette}`}
            finalFocus={() => document.getElementById(id)}
          >
            <span aria-hidden="true" className={styles.headerFades} />
            <div className={modalStyles.scrollBody} data-dialog-scroll>
              <GoalRecap
                key={day}
                data={data}
                day={day}
                rows={rows}
                onNavigate={navigateAway}
              />
            </div>
          </ResponsiveDialogSurface>
        </ResponsiveDialog>
      </>
    );
  }
  const header = subjectGoalHeader(rows);
  return (
    <>
      {trigger}
      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        returnFocus={() => document.getElementById(id)}
        headerVariant="intake"
        surfaceClassName={styles.dialog + " " + styles.medicationGoal}
        restoreScroll={false}
        showFooterNavigation={false}
        title={
          <span className={styles.dialogHeading} style={paint}>
            <GoalOrbit />
            <span className="truncate">{target.name} · Goal progress</span>
          </span>
        }
        context={
          <time dateTime={day}>
            {formatDay(day, {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </time>
        }
        contextDetail={header.detail}
        description={header.description}
      >
        <GoalSubjectDetail
          data={data}
          day={day}
          medication={target.medication}
          rows={rows}
          onNavigate={navigateAway}
        />
      </ResponsiveModal>
    </>
  );
}
