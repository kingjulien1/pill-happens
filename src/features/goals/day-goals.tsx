"use client";

import Link from "next/link";
import {
  useId,
  useMemo,
  useState,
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
import { goalHref, goalLimit, goalUnit, unitLabel } from "./lib/goal-target";
import {
  goalDayReadings,
  goalDaySummary,
  percentOfGoal,
  shortGoalDate,
  seriesSubject,
  type DayGoalReading,
} from "./lib/goal-progress";
import { getMedicationCategories } from "@/features/medications/lib/medication-categories";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { DialogFooterNavigation } from "@/components/dialogs/dialog-footer-navigation";
import { getMedicationOutlineIcon } from "@/features/medications/lib/medication-appearance";
import { MedicationGlyph } from "@/features/medications/medication-icon";
import { MedicationCategoryGlyph } from "@/features/medications/medication-category-glyph";
import { GoalOrbit } from "./goal-orbit";
import { CheckInTrigger } from "@/components/buttons/check-in-trigger";
import { GoalMeter } from "./goal-meter";
import { StatisticBar } from "@/components/statistics/statistic-bar";
import { DialogSubsectionHeader } from "@/components/dialogs/dialog-subsection";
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
  const share = percentOfGoal(amount, limit);
  const latest = entries[0];
  const detailsId = useId();
  const [expanded, setExpanded] = useState(false);
  return (
    <article
      className={styles.card}
      data-status={status}
      data-goal-panel={reading.key}
    >
      <header className={styles.cardHead}>
        <div className={styles.identity}>
          <span className={styles.glyph} aria-hidden="true">
            {goal.category
              ? <MedicationCategoryGlyph category={goal.category} size={20} />
              : <MedicationGlyph icon={reading.medication?.icon} className="size-5" />}
          </span>
          <div className={styles.name}>
            <h4>{subject
              ? <Link href={subject} onNavigate={onNavigate}>{name} <ArrowUpRight size={12} aria-hidden="true" /></Link>
              : name}</h4>
            <small>{unit === "intakes" ? "Intake count" : "Logged dose"}</small>
          </div>
        </div>
        <GoalBadge status={status} />
      </header>
      <div className={styles.figures}>
        <div>
          <strong className={styles.amount}>
            {amount === null ? "—" : formatDose(amount)}
            <small>{unitLabel(unit, amount)}</small>
          </strong>
          <span className={styles.limit}>of {format(limit)} daily maximum</span>
        </div>
        {share && <b className={styles.share}>{share}</b>}
      </div>
      <GoalMeter amount={amount} limit={limit} />
      <div className={styles.cardFoot}>
        <span>
          {entries.length} {entries.length === 1 ? "entry" : "entries"}
          {latest && <> · Last <time dateTime={latest.takenAt}>{toLocalInput(latest.takenAt, timezone).slice(-5)}</time></>}
        </span>
        <button
          type="button"
          className={styles.tool}
          aria-expanded={expanded}
          aria-controls={detailsId}
          aria-label={`${expanded ? "Hide" : "Show"} details for ${name} in ${unit}`}
          onClick={() => setExpanded(!expanded)}
        >
          Details <ChevronDown aria-hidden="true" size={14} />
        </button>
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
  const summary = goalDaySummary(rows);
  const headingId = useId();
  return (
    <div
      className={styles.groups}
      style={journalDashboardPaint(data.medications)}
      data-goal-recap
    >
      {rows.length > 0 && (
        <section className={styles.overview} aria-label="Daily overview">
          <div className={styles.overviewHead}>
            <div>
              <h3>Daily overview</h3>
              <p>Entries logged for {summary.assessed} of {rows.length} {rows.length === 1 ? "goal" : "goals"}</p>
            </div>
            <Link href={`/history/${day}`} onNavigate={onNavigate}>
              <CalendarDays size={14} aria-hidden="true" /> Day log
            </Link>
          </div>
          <StatisticBar
            label="Share of this day’s goals by status"
            segments={[
              { label: "Within goal", value: summary.within, tone: "blue" },
              { label: "Above goal", value: summary.above, tone: "fuchsia" },
              { label: "Unlogged", value: summary.unlogged, tone: "violet" },
            ]}
          />
        </section>
      )}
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
            <DialogSubsectionHeader
              headingId={headingId + (byClass ? "-classes" : "-medications")}
              caption={byClass ? <><Layers2 />Class goals</> : <><Pill />Medication goals</>}
              detail={group.length + (group.length === 1 ? " goal" : " goals")}
            />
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
        <p className={styles.empty}>No goals were set for this tracking day. Open Manage goals to choose a medication or class and set a daily maximum.</p>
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
}: GoalCheckInProps & {
  rows: DayGoalReading[];
  target?: DayGoalReading;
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
      {trigger}
      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        returnFocus={() => document.getElementById(id)}
        headerVariant={target ? "intake" : "check-in"}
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
          <time dateTime={day}>
            {header ? formatDay(day, { weekday: "short", month: "short", day: "numeric" }) : formatDay(day, {
              weekday: "long",
              month: undefined,
              day: undefined,
            })}
          </time>
        }
        contextDetail={header?.detail ?? formatDay(day, { weekday: undefined, month: "long" })}
        description={header?.description ?? "See how each saved total compares with its daily maximum. Open Details for the entries behind a goal."}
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
