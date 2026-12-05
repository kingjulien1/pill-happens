"use client";

import Link from "next/link";
import {
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  Layers2,
  Pill,
  SlidersHorizontal,
  Target,
} from "lucide-react";
import {
  dayIntakes,
  doseMg,
  formatDay,
  formatDose,
  toLocalInput,
  type AppData,
  type Intake,
} from "@/lib/domain";
import { goalHref, goalLimit, goalUnit, unitLabel } from "@/lib/goal-target";
import {
  goalDayReadings,
  goalDaySummary,
  shortGoalDate,
  seriesSubject,
  type DayGoalReading,
} from "@/lib/goal-progress";
import { getMedicationCategories } from "@/lib/medication-categories";
import { journalDashboardPaint } from "@/lib/today-control-paint";
import { JournalDialogSubheading } from "./journal-dialog-subheading";
import { ResponsiveModal } from "./responsive-modal";
import { DialogFooterNavigation } from "./dialog-footer-navigation";
import { getMedicationOutlineIcon } from "@/lib/medication-appearance";
import { MedicationGlyph } from "./medication-icon";
import { MedicationCategoryGlyph } from "./medication-category-glyph";
import { GoalOrbit } from "./goal-orbit";
import { CheckInTrigger } from "./check-in-trigger";
import { GoalMeter } from "./goal-meter";
export { GoalMeter } from "./goal-meter";
import { GoalSubjectDetail } from "./medication-goal-detail";
import { GoalBadge } from "./goal-progress";
import styles from "./day-goals.module.css";

function GoalCard({
  data,
  reading,
  day,
  entries,
  timezone,
  onNavigate,
}: {
  data: AppData;
  reading: DayGoalReading;
  day: string;
  entries: Intake[];
  timezone: string;
  onNavigate: () => void;
}) {
  const { goal, amount, name, status } = reading;
  const unit = goalUnit(goal);
  const limit = goalLimit(goal);
  const format = (n: number) => formatDose(n) + " " + unitLabel(unit, n);
  const subject = goal.category
    ? "/medications/categories/" + goal.category
    : reading.medication
      ? "/medications/" + encodeURIComponent(reading.medication.id)
      : null;
  const SubjectIcon = goal.category ? Layers2 : Pill;
  const detailsId = useId();
  const [expanded, setExpanded] = useState(false);
  return (
    <article
      className={styles.card}
      data-status={status}
      data-goal-panel={reading.key}
    >
      <header className={styles.cardHead}>
        <strong
          className={styles.amount}
          aria-label={amount === null ? "No intake logged" : format(amount) + " logged"}
        >
          {amount === null ? "—" : formatDose(amount)}
          <small>{unitLabel(unit, amount)}</small>
        </strong>
        <h4>
          <Link
            href={goalHref(reading.key, day)}
            onNavigate={onNavigate}
            title={name + " goal history"}
          >
            {name}
          </Link>
        </h4>
        {subject && (
          <Link
            className={styles.tool}
            href={subject}
            onNavigate={onNavigate}
            aria-label={`Open ${name} ${goal.category ? "class" : "medication"}`}
            title={goal.category ? "Medication class" : "Medication details"}
          >
            <SubjectIcon />
          </Link>
        )}
        <Link
          className={styles.tool}
          href={`/history/${day}`}
          onNavigate={onNavigate}
          aria-label={`Open daily log for ${shortGoalDate(day)}`}
          title="Open daily log"
        >
          <CalendarDays />
        </Link>
        <button
          type="button"
          className={styles.tool}
          aria-expanded={expanded}
          aria-controls={detailsId}
          aria-label={`${expanded ? "Hide" : "Show"} details for ${name} in ${unit}`}
          title={expanded ? "Hide details" : "Show details"}
          onClick={() => setExpanded(!expanded)}
        >
          <ChevronDown />
        </button>
      </header>
      <GoalMeter amount={amount} limit={limit} />
      <div className={styles.cardFoot}>
        <span>
          Daily goal <b>{format(limit)}</b>
        </span>
        <GoalBadge status={status} />
      </div>
      <div id={detailsId} hidden={!expanded} className={styles.details}>
        {expanded && (
          <>
            <div className={styles.detailHead}>
              <strong>Daily checkpoint</strong>
              <span>
                From {shortGoalDate(goal.startsOn)}
                {goal.endsOn && " to " + shortGoalDate(goal.endsOn)}
              </span>
            </div>
            {amount !== null && (
              <p>
                {amount === limit
                  ? "The logged total matches your goal."
                  : format(Math.abs(Number((amount - limit).toFixed(8)))) +
                    (amount > limit ? " above" : " below") +
                    " your goal."}
              </p>
            )}
            {goal.note && <blockquote>{goal.note}</blockquote>}
            {goal.category && unit === "mg" && (
              <p>
                Class totals add the milligrams recorded for each medication.
                Their strengths can differ.
              </p>
            )}
            <div className={styles.detailHead}>
              <strong>Log entries</strong>
              <span>{entries.length}</span>
            </div>
            {entries.slice(0, 4).map((entry) => (
              <Link
                key={entry.id}
                className={styles.record}
                href={`/history/${day}?intake=${encodeURIComponent(entry.id)}`}
                onNavigate={onNavigate}
              >
                <time dateTime={entry.takenAt}>
                  {toLocalInput(entry.takenAt, timezone).slice(-5)}
                </time>
                <span>{entry.medicationName}</span>
                <b>{format(unit === "intakes" ? entry.quantity : doseMg(entry))}</b>
                <ArrowUpRight />
              </Link>
            ))}
            {!entries.length && <p>No matching intake logged this day.</p>}
            <SubjectGoalCheckIn data={data} day={day} subject={seriesSubject(reading.key)} onNavigateAway={onNavigate} />
            <div className={styles.moreLinks}>
              <Link href={goalHref(reading.key, day)} onNavigate={onNavigate}>
                <ChartNoAxesCombined />
                Goal history
              </Link>
              {entries.length > 4 && (
                <Link href={`/history/${day}`} onNavigate={onNavigate}>
                  All {entries.length} entries <ArrowUpRight />
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </article>
  );
}

function GoalRecap({
  data,
  day,
  rows,
  onNavigate,
}: {
  data: AppData;
  day: string;
  rows: DayGoalReading[];
  onNavigate: () => void;
}) {
  const entries = useMemo(() => {
    const classes = new Map(
      data.medications.map((m) => [m.id, getMedicationCategories(m)]),
    );
    const groups = new Map<string, Intake[]>();
    for (const intake of dayIntakes(data, day).sort(
      (a, b) => Date.parse(b.takenAt) - Date.parse(a.takenAt),
    )) {
      const keys = [
        intake.medicationId,
        ...(classes.get(intake.medicationId) ?? []).map((c) => "class:" + c),
      ];
      for (const key of keys) {
        const group = groups.get(key);
        if (group) group.push(intake);
        else groups.set(key, [intake]);
      }
    }
    return groups;
  }, [data, day]);
  return (
    <div
      className={styles.groups}
      style={journalDashboardPaint(data.medications)}
      data-goal-recap
    >
      {[false, true].map((byClass) => {
        const group = rows.filter((r) => Boolean(r.goal.category) === byClass);
        if (!group.length) return null;
        return (
          <section
            key={String(byClass)}
            className={styles.sheet}
            data-scope={byClass ? "class" : "medication"}
            aria-label={byClass ? "Class goals" : "Medication goals"}
          >
            <h3 className={styles.groupHeading}>
              {byClass ? <Layers2 /> : <Pill />}
              {byClass ? "Class goals" : "Medication goals"}
              <span>{group.length}</span>
            </h3>
            {group.map((reading) => (
              <GoalCard
                key={reading.key}
                data={data}
                reading={reading}
                day={day}
                entries={
                  entries.get(
                    reading.goal.category
                      ? "class:" + reading.goal.category
                      : reading.goal.medicationId,
                  ) ?? []
                }
                timezone={data.settings.timezone}
                onNavigate={onNavigate}
              />
            ))}
          </section>
        );
      })}
      {!rows.length && (
        <p className={styles.empty}>No goals were set for this tracking day.</p>
      )}
      <DialogFooterNavigation>
        <Link className={styles.allGoals} href="/goals" onNavigate={onNavigate}>
          <SlidersHorizontal /> Manage goals
        </Link>
      </DialogFooterNavigation>
    </div>
  );
}

function subjectGoalHeader(rows: DayGoalReading[]) {
  const compared = rows.map(({ goal, amount }) => {
    const limit = goalLimit(goal);
    const unit = goalUnit(goal);
    return amount === null
      ? `Goal: ${formatDose(limit)} ${unitLabel(unit, limit)}`
      : `${formatDose(amount)} of ${formatDose(limit)} ${unitLabel(unit, limit)}`;
  });
  const first = rows[0];
  const difference = Number(((first.amount ?? 0) - goalLimit(first.goal)).toFixed(8));
  let summary = "Each total reflects saved entries for this day.";
  if (first.amount === null) summary = "No intake has been logged for this day.";
  else if (rows.length === 1) {
    summary = difference === 0
      ? "Your saved total matches your daily goal."
      : `Your saved total is ${formatDose(Math.abs(difference))} ${unitLabel(goalUnit(first.goal), Math.abs(difference))} ${difference > 0 ? "above" : "below"} your daily goal.`;
  }
  return {
    detail: compared.join(" · "),
    description: summary + " Saving your draft updates the total. Choose a chart day to compare its total and goal.",
  };
}

type GoalCheckInProps = {
  data: AppData;
  day: string;
  onNavigateAway?: () => void;
};

type OverviewOptions = {
  hideWhenEmpty?: boolean;
  renderInDock?: (trigger: ReactNode) => ReactNode;
};

export function GoalCheckIn({
  hideWhenEmpty,
  renderInDock,
  ...props
}: GoalCheckInProps & OverviewOptions) {
  const rows = goalDayReadings(props.data, props.day);
  if (hideWhenEmpty && !rows.length) return null;
  return <GoalCheckInDialog {...props} rows={rows} renderInDock={renderInDock} />;
}

export function SubjectGoalCheckIn({
  data,
  day,
  subject,
  onNavigateAway,
}: GoalCheckInProps & { subject: string }) {
  const rows = useMemo(
    () => goalDayReadings(data, day).filter((row) => seriesSubject(row.key) === subject),
    [data, day, subject],
  );
  if (!rows.length) return null;
  return <GoalCheckInDialog data={data} day={day} rows={rows} target={rows[0]} onNavigateAway={onNavigateAway} />;
}

function GoalCheckInDialog({
  data,
  day,
  onNavigateAway,
  rows,
  target,
  renderInDock,
}: GoalCheckInProps & {
  rows: DayGoalReading[];
  target?: DayGoalReading;
  renderInDock?: OverviewOptions["renderInDock"];
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const header = target ? subjectGoalHeader(rows) : undefined;
  const paint = journalDashboardPaint(data.medications);
  const trigger = (
    <CheckInTrigger
      id={id}
      icon={Target}
      label="Open Goal Check-In"
      summary={target ? target.name : goalDaySummary(rows).label || "View goals"}
      summaryIcon={target && (
        target.goal.category
          ? <MedicationCategoryGlyph category={target.goal.category} outline />
          : <MedicationGlyph icon={getMedicationOutlineIcon(target.medication?.icon)} />
      )}
      open={open}
      onOpen={() => setOpen(true)}
    />
  );
  function navigateAway() {
    setOpen(false);
    onNavigateAway?.();
  }
  return (
    <>
      {renderInDock ? renderInDock(trigger) : trigger}
      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        returnFocus={() => document.getElementById(id)}
        headerVariant="intake"
        surfaceClassName={header ? styles.dialog + " " + styles.medicationGoal : styles.dialog}
        restoreScroll={false}
        showFooterNavigation={false}
        title={
          <span className={styles.dialogHeading} style={paint}>
            <GoalOrbit />
            <span className="truncate">{target ? target.name + " · Goal progress" : "Goal Check-In"}</span>
          </span>
        }
        context={
          <JournalDialogSubheading
            title={
              <time dateTime={day}>
                {header ? formatDay(day, { weekday: "short", month: "short", day: "numeric" }) : formatDay(day, {
                  weekday: "long",
                  month: undefined,
                  day: undefined,
                })}
              </time>
            }
            detail={header?.detail ?? formatDay(day, { weekday: undefined, month: "long" })}
          />
        }
        description={header?.description ?? "Compare your saved intakes with the day’s goals."}
      >
        {target ? (
          <GoalSubjectDetail data={data} day={day} medication={target.medication} rows={rows} onNavigate={navigateAway} />
        ) : <GoalRecap
          key={day}
          data={data}
          day={day}
          rows={rows}
          onNavigate={navigateAway}
        />}
      </ResponsiveModal>
    </>
  );
}
