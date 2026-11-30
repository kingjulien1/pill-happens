"use client";

import Link from "next/link";
import {
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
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
  percentOfGoal,
  shortGoalDate,
  type DayGoalReading,
} from "@/lib/goal-progress";
import { getMedicationCategories } from "@/lib/medication-categories";
import { journalDashboardPaint } from "@/lib/today-control-paint";
import { JournalDialogSubheading } from "./journal-dialog-subheading";
import { ResponsiveModal } from "./responsive-modal";
import { DialogFooterNavigation } from "./dialog-footer-navigation";
import { GoalOrbit } from "./goal-orbit";
import { DailyGoalMeter } from "./daily-goal-meter";
import { GoalDetailDialog } from "./goal-detail-dialog";
import { GoalBadge, goalMedicationIcon } from "./goal-progress";
import { MedicationIcon } from "./medication-icon";
import { MedicationCategoryIcon } from "./medication-category-icon";
import checkInStyles from "./daily-check-in.module.css";
import { useVisibleMotion } from "./use-visible-motion";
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
  onOpen,
}: {
  reading: DayGoalReading;
  day: string;
  entries: Intake[];
  timezone: string;
  onNavigate: () => void;
  onOpen: (trigger: HTMLButtonElement) => void;
}) {
  const { goal, amount, name, status } = reading;
  const unit = goalUnit(goal);
  const limit = goalLimit(goal);
  const percentage = percentOfGoal(amount, limit);
  const difference =
    amount === null ? null : Number((amount - limit).toFixed(8));
  const format = (n: number) => formatDose(n) + " " + unitLabel(unit, n);
  const subject = goal.category
    ? "/medications/categories/" + goal.category
    : reading.medication
      ? "/medications/" + encodeURIComponent(reading.medication.id)
      : null;
  const SubjectIcon = goal.category ? Layers2 : Pill;
  const artwork = goalMedicationIcon(name, reading.medication?.icon);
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
          aria-label={
            amount === null ? "No intake logged" : format(amount) + " logged"
          }
        >
          {amount === null ? "—" : formatDose(amount)}
          <small>{unitLabel(unit, amount)}</small>
        </strong>
        <h4>
          <button
            type="button"
            className={styles.subject}
            aria-haspopup="dialog"
            aria-label={`Explore ${name} goal in ${unit}`}
            title="View day and checkpoint history"
            onClick={(event) => onOpen(event.currentTarget)}
          >
            {goal.category ? (
              <MedicationCategoryIcon
                category={goal.category}
                className={styles.subjectIcon}
              />
            ) : (
              <MedicationIcon
                small
                icon={artwork}
                color={reading.medication?.color}
                rotation={reading.medication?.iconRotation}
                className={styles.subjectIcon}
              />
            )}
            <span>{name}</span>
          </button>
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
          title={expanded ? "Collapse quick summary" : "Expand quick summary"}
          onClick={() => setExpanded(!expanded)}
        >
          <ChevronDown />
        </button>
      </header>
      <DailyGoalMeter entries={entries} unit={unit} limit={limit} amount={amount} />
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
            {difference !== null && (
              <p>
                {difference === 0 ? (
                  "The logged total matches your goal."
                ) : (
                  <>
                    <b>{format(Math.abs(difference))}</b>{" "}
                    {difference > 0 ? "above" : "below"} your daily goal
                    {percentage !== null && (
                      <> ({percentOfGoal(Math.abs(difference), limit)})</>
                    )}
                    .
                  </>
                )}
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
              <span>
                {entries.length}
                {limit > 0 && entries.length > 0 && " · % of daily goal"}
              </span>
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
                {limit > 0 && (
                  <small title="Share of the daily goal">
                    {percentOfGoal(
                      unit === "intakes" ? 1 : doseMg(entry),
                      limit,
                    )}
                  </small>
                )}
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
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const origin = useRef<HTMLButtonElement | null>(null);
  const selected = rows.find((row) => row.key === selectedKey);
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
  const relatedEntries = (row: DayGoalReading) =>
    entries.get(
      row.goal.category ? "class:" + row.goal.category : row.goal.medicationId,
    ) ?? [];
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
                reading={reading}
                day={day}
                entries={relatedEntries(reading)}
                onOpen={(trigger) => {
                  origin.current = trigger;
                  setSelectedKey(reading.key);
                  setDetailOpen(true);
                }}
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
      {selected && (
        <GoalDetailDialog
          key={selected.key}
          data={data}
          day={day}
          reading={selected}
          entries={relatedEntries(selected)}
          open={detailOpen}
          onOpenChange={setDetailOpen}
          onClosed={() => setSelectedKey(null)}
          returnFocus={origin}
          onNavigate={() => {
            setDetailOpen(false);
            onNavigate();
          }}
        />
      )}
    </div>
  );
}

function DayGoalTrigger({
  id,
  paint,
  summary,
  open,
  onOpen,
  label,
}: {
  id: string;
  paint: CSSProperties;
  summary: string;
  open: boolean;
  onOpen: () => void;
  label: string;
}) {
  const trigger = useVisibleMotion<HTMLButtonElement>(true);
  return (
    <button
      id={id}
      ref={trigger}
      type="button"
      className={styles.surface + " " + styles.trigger}
      style={paint}
      data-day-goals
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onOpen}
    >
      <GoalOrbit viewport={false} />
      <strong>{label}</strong>
      <span className={styles.summary}>
        {summary
          .split(/(\d+)/)
          .map((part, i) => (i % 2 === 1 ? <b key={i}>{part}</b> : part))}
      </span>
      <span className={styles.exitMark}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            className={styles.exitFrame}
            d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6"
          />
          <path className={styles.exitWake} d="m6 12 3-3m2 8 3-3" />
          {/* Enlarge the exit arrow by 30% in its geometry to keep the stroke uniform. */}
          <path
            className={styles.exitArrow}
            d="M10.3 13.7 22 2M14.2 2H22v7.8"
          />
        </svg>
      </span>
    </button>
  );
}

export function DayGoals({
  data,
  day,
  onNavigateAway,
  label = "Goal check-in",
  renderInDock,
}: {
  data: AppData;
  day: string;
  onNavigateAway?: () => void;
  label?: string;
  renderInDock?: (trigger: ReactNode) => ReactNode;
}) {
  const rows = useMemo(() => goalDayReadings(data, day), [data, day]);
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!renderInDock && !onNavigateAway && !rows.length) return null;
  const paint = journalDashboardPaint(data.medications);
  const trigger = (
    <DayGoalTrigger
      id={id}
      paint={paint}
      summary={goalDaySummary(rows).label || "View goals"}
      open={open}
      onOpen={() => setOpen(true)}
      label={label}
    />
  );
  return (
    <>
      {renderInDock ? renderInDock(trigger) : trigger}
      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        returnFocus={() => document.getElementById(id)}
        headerVariant="intake"
        surfaceClassName={styles.dialog}
        restoreScroll={false}
        showFooterNavigation={false}
        title={
          <span className={styles.dialogHeading} style={paint}>
            <GoalOrbit />
            <span className="truncate">Goal Check-In</span>
          </span>
        }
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
        description="Compare your saved intakes with the day’s goals. Open a card to see each entry and its checkpoint history."
      >
        <div className={`${checkInStyles.form} ${checkInStyles.intakeHeaderSpacing}`}>
          <GoalRecap
            key={day}
            data={data}
            day={day}
            rows={rows}
            onNavigate={() => {
              setOpen(false);
              onNavigateAway?.();
            }}
          />
        </div>
      </ResponsiveModal>
    </>
  );
}
