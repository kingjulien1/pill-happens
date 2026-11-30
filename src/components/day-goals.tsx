"use client";

import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  Layers2,
  Orbit,
  Pill,
  SlidersHorizontal,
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
  type DayGoalReading,
} from "@/lib/goal-progress";
import { getMedicationCategories } from "@/lib/medication-categories";
import { JournalDialogSubheading } from "./journal-dialog-subheading";
import { ResponsiveModal } from "./responsive-modal";
import { GoalBadge } from "./goal-progress";
import styles from "./day-goals.module.css";

export function GoalMeter({
  amount,
  limit,
}: {
  amount: number | null;
  limit: number;
}) {
  const scale = Math.max(limit, amount ?? 0);
  const target = scale ? (limit / scale) * 100 : 0;
  const fill = scale ? ((amount ?? 0) / scale) * 100 : 0;
  return (
    <div className={styles.track} aria-hidden="true">
      <div className={styles.fill} style={{ width: fill + "%" }}>
        {amount !== null && amount > limit && (
          <i style={{ insetInlineStart: target + "%" }} />
        )}
      </div>
      <i className={styles.notch} style={{ insetInlineStart: target + "%" }} />
    </div>
  );
}

function GoalCard({
  reading,
  day,
  entries,
  timezone,
  onNavigate,
}: {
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
        <h4>
          <Link
            href={goalHref(reading.key, day)}
            onNavigate={onNavigate}
            title={name + " goal history"}
          >
            {name}
            <ArrowUpRight />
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
      </header>
      <div className={styles.numbers}>
        <strong>
          {amount === null ? (
            <span aria-label="No intake logged">—</span>
          ) : (
            formatDose(amount)
          )}{" "}
          <small>{unitLabel(unit, amount)} logged</small>
        </strong>
        <span>
          Goal <b>{format(limit)}</b>
        </span>
      </div>
      <GoalMeter amount={amount} limit={limit} />
      <div className={styles.cardFoot}>
        <GoalBadge status={status} />
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={detailsId}
          aria-label={`${expanded ? "Hide" : "Show"} details for ${name} in ${unit}`}
          onClick={() => setExpanded(!expanded)}
        >
          Details <ChevronDown />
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
              <strong>Logged intakes</strong>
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
                <b>{formatDose(doseMg(entry))} mg</b>
                <ArrowUpRight />
              </Link>
            ))}
            {!entries.length && <p>No matching intake logged this day.</p>}
            <div className={styles.moreLinks}>
              <Link href={goalHref(reading.key, day)} onNavigate={onNavigate}>
                <ChartNoAxesCombined />
                Goal history
              </Link>
              {entries.length > 4 && (
                <Link href={`/history/${day}`} onNavigate={onNavigate}>
                  All {entries.length} intakes <ArrowUpRight />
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
    <div className={styles.groups} data-goal-recap>
      {[false, true].map((byClass) => {
        const group = rows.filter((r) => Boolean(r.goal.category) === byClass);
        if (!group.length) return null;
        return (
          <section
            key={String(byClass)}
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
      <Link className={styles.allGoals} href="/goals" onNavigate={onNavigate}>
        <SlidersHorizontal /> Manage goals <ArrowUpRight />
      </Link>
    </div>
  );
}

export function DayGoals({
  data,
  day,
  onLeaveCheckIn,
}: {
  data: AppData;
  day: string;
  onLeaveCheckIn?: () => void;
}) {
  const rows = goalDayReadings(data, day);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (!onLeaveCheckIn && !rows.length) return null;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        data-day-goals
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Orbit />
        <strong>Goal check-in</strong>
        <span>{goalDaySummary(rows).label || "View goals"}</span>
        <ChevronRight />
      </button>
      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        returnFocus={trigger}
        headerVariant="intake"
        surfaceClassName={styles.dialog}
        restoreScroll={false}
        title={<span className="block truncate pe-2">Goal Check-In</span>}
        context={
          <JournalDialogSubheading
            title={
              <time dateTime={day}>
                {formatDay(day, {
                  weekday: "long",
                  month: undefined,
                  day: undefined,
                })}
              </time>
            }
            detail={formatDay(day, { weekday: undefined, month: "long" })}
          />
        }
        description="Your logged totals against each daily goal. Open a card’s details to see the intakes behind it."
      >
        <GoalRecap
          key={day}
          data={data}
          day={day}
          rows={rows}
          onNavigate={() => {
            setOpen(false);
            onLeaveCheckIn?.();
          }}
        />
      </ResponsiveModal>
    </>
  );
}
