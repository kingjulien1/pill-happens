"use client";

import Link from "next/link";
import {
  useId,
  useMemo,
  useState,
} from "react";
import {
  ArrowUpRight,
  CalendarRange,
  ListChecks,
  NotebookPen,
  ChartNoAxesCombined,
  ChevronDown,
  Layers2,
  Pill,
  SlidersHorizontal,
  Target,
} from "lucide-react";
import {
  dayIntakes,
  dayKey,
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
  shortGoalDate,
  seriesSubject,
  type DayGoalReading,
} from "./lib/goal-progress";
import { getMedicationCategories } from "@/features/medications/lib/medication-categories";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { DialogFooterLink, DialogFooterNavigation } from "@/components/dialogs/dialog-footer-navigation";
import { getMedicationOutlineIcon } from "@/features/medications/lib/medication-appearance";
import { MedicationGlyph } from "@/features/medications/medication-icon";
import { MedicationCategoryGlyph } from "@/features/medications/medication-category-glyph";
import { GoalOrbit } from "./goal-orbit";
import { CheckInTrigger } from "@/components/buttons/check-in-trigger";
import { StatisticBar } from "@/components/statistics/statistic-bar";
import { DialogSubsectionHeader } from "@/components/dialogs/dialog-subsection";
export { GoalMeter } from "./goal-meter";
import { GoalSubjectDetail } from "./medication-goal-detail";
import { GoalBadge } from "./goal-progress";
import { GoalCheckInHeader } from "./goal-check-in-header";
import { ResponsiveDialog, ResponsiveDialogSurface } from "@/components/dialogs/responsive-dialog";
import themedStyles from "@/components/dialogs/themed-dialog.module.css";
import modalStyles from "@/components/dialogs/responsive-modal.module.css";
import { GoalRecapOverview } from "./goal-recap-overview";
import { goalRecapDrafts, noDraftContribution } from "./lib/goal-recap-drafts";
import { useJournalWorkspace, useWorkspaceSnapshot } from "@/providers/journal-drafts";
import { useJournal } from "@/providers/journal-provider";
import styles from "./day-goals.module.css";

function GoalCard({
  data,
  reading,
  day,
  entries,
  draft,
  now,
  onNavigate,
  directory,
}: {
  data: AppData;
  reading: DayGoalReading;
  day: string;
  entries: Intake[];
  draft: typeof noDraftContribution;
  now: Date | null;
  onNavigate?: () => void;
  directory?: boolean;
}) {
  const { goal, amount, name, status } = reading;
  const unit = goalUnit(goal);
  const limit = goalLimit(goal);
  const format = (n: number) => formatDose(n) + " " + unitLabel(unit, n);
  const formattedAmount = (n: number) => (
    <>
      <b className={styles.number}>{formatDose(n)}</b>{" "}
      <small>{unitLabel(unit, n)}</small>
    </>
  );
  const subject = goal.category
    ? "/medications/categories/" + goal.category
    : reading.medication
      ? "/medications/" + encodeURIComponent(reading.medication.id)
      : null;
  const logged = amount ?? 0;
  const unchanged = Math.max(0, Number((logged - draft.replaced).toFixed(8)));
  const projected = Number((unchanged + draft.drafts).toFixed(8));
  const remaining = Math.max(0, Number((limit - projected).toFixed(8)));
  const timezone = data.settings.timezone;
  const latest = entries[0];
  const elapsed =
    latest && now
      ? Math.floor((now.getTime() - Date.parse(latest.takenAt)) / 60000)
      : null;
  const detailsId = useId();
  const [expanded, setExpanded] = useState(false);
  const summary = (
    <>
      <header className={styles.cardHead}>
        <div className={styles.identity}>
          <span className={styles.glyph} aria-hidden="true">
            {goal.category ? (
              <MedicationCategoryGlyph category={goal.category} size={15} />
            ) : (
              <MedicationGlyph
                icon={reading.medication?.icon}
                className={styles.medIcon}
              />
            )}
          </span>
          <h4 title={name}>
            {subject && !directory ? (
              <Link href={subject} onNavigate={onNavigate}>
                {name}
              </Link>
            ) : (
              name
            )}
          </h4>
          <span className={styles.goalUnit}>
            {unit === "intakes" ? "Count" : "Dose"}
          </span>
        </div>
        <GoalBadge status={status} />
      </header>
      {(directory || status !== "unlogged") && <>
      <StatisticBar
        label={name + ", projected daily total"}
        maximum={limit}
        marker={projected > limit ? limit : undefined}
        segments={[
          {
            label: "Entries",
            value: unchanged,
            display: formattedAmount(unchanged),
            tone: "blue",
          },
          {
            label: "Drafts",
            value: draft.drafts,
            display: formattedAmount(draft.drafts),
            tone: "violet",
          },
          {
            label: "Left",
            value: remaining,
            display: formattedAmount(remaining),
            tone: "remaining",
          },
        ]}
      />
      <div className={styles.stats}>
        <span
          title="Logged / daily maximum"
          aria-label={format(logged) + " logged of " + format(limit)}
        >
          <b>{formatDose(logged)}</b>
          <span className={styles.slash}>/</span>
          <b>{formatDose(limit)}</b> {unitLabel(unit, limit)}
        </span>
        <span>
          <b>{entries.length}</b> {entries.length === 1 ? "entry" : "entries"}
        </span>
        {latest && (
          <span>
            Last{" "}
            <time dateTime={latest.takenAt}>
              <b>{toLocalInput(latest.takenAt, timezone).slice(-5)}</b>
            </time>
          </span>
        )}
        {elapsed !== null && elapsed >= 0 && (
          <span>
            {elapsed >= 60 && (
              <>
                <b>{Math.floor(elapsed / 60)}</b>h{" "}
              </>
            )}
            <b>{elapsed % 60}</b>m ago
          </span>
        )}
      </div>
      </>}
    </>
  );
  if (directory) {
    return (
      <Link
        className={styles.card}
        href={goalHref(reading.key)}
        aria-label={`Open ${name} ${unit === "mg" ? "dose" : "count"} goal`}
        data-status={status}
      >
        {summary}
        <span className={styles.openGoal}>Open goal <ArrowUpRight size={14} /></span>
      </Link>
    );
  }
  return (
    <article
      className={styles.card}
      data-status={status}
      data-scope={goal.category ? "class" : "medication"}
      data-goal-panel={reading.key}
    >
      {summary}
      <button
        type="button"
        className={styles.tool}
        aria-expanded={expanded}
        aria-controls={detailsId}
        aria-label={`${expanded ? "Hide" : "Show"} details for ${name} in ${unit}`}
        onClick={() => setExpanded(!expanded)}
      >
        <span className={styles.tabFace}>
          <ChevronDown aria-hidden="true" />
          {expanded ? "Hide details" : "Details"}
          <ChevronDown aria-hidden="true" />
        </span>
      </button>
      <div id={detailsId} hidden={!expanded} className={styles.details}>
        {expanded && (
          <>
            <div className={styles.plan}>
              <CalendarRange size={19} aria-hidden="true" />
              <div>
                <h5>{name}</h5>
                <p>
                  From{" "}
                  <time dateTime={goal.startsOn}>
                    {shortGoalDate(goal.startsOn)}
                  </time>
                  {goal.endsOn && (
                    <>
                      {" "}
                      to{" "}
                      <time dateTime={goal.endsOn}>
                        {shortGoalDate(goal.endsOn)}
                      </time>
                    </>
                  )}
                </p>
              </div>
            </div>
            <dl className={styles.balance}>
              <div>
                <dt>Logged</dt>
                <dd>{formattedAmount(logged)}</dd>
              </div>
              <div>
                <dt>After drafts</dt>
                <dd>{formattedAmount(projected)}</dd>
              </div>
              <div>
                <dt>{projected > limit ? "Over goal" : "Left"}</dt>
                <dd>
                  {formattedAmount(
                    Math.abs(Number((limit - projected).toFixed(8))),
                  )}
                </dd>
              </div>
            </dl>
            {draft.replaced > 0 && (
              <p className={styles.note}>
                The preview replaces {format(draft.replaced)} from edited
                entries. Your logged total changes when you save.
              </p>
            )}
            {draft.incomplete > 0 && (
              <p className={styles.note}>
                {draft.incomplete} unfinished{" "}
                {draft.incomplete === 1 ? "draft is" : "drafts are"} waiting for
                a quantity.
              </p>
            )}
            {goal.note && (
              <blockquote>
                <NotebookPen size={14} aria-hidden="true" />
                {goal.note}
              </blockquote>
            )}
            {goal.category && unit === "mg" && (
              <p className={styles.note}>
                Class totals add each medication’s recorded milligrams using its
                strength at the time.
              </p>
            )}
            <div className={styles.detailHead}>
              <h5>
                <ListChecks size={15} aria-hidden="true" />
                Logged entries
              </h5>
              <span>Newest first</span>
            </div>
            {entries.length ? (
              <ul className={styles.records}>
                {entries.slice(0, 4).map((entry) => (
                  <li key={entry.id}>
                    <Link
                      className={styles.record}
                      href={`/history/${day}?intake=${encodeURIComponent(entry.id)}`}
                      onNavigate={onNavigate}
                    >
                      <time dateTime={entry.takenAt}>
                        {toLocalInput(entry.takenAt, timezone).slice(-5)}
                      </time>
                      <span>{entry.medicationName}</span>
                      <strong>
                        {format(
                          unit === "intakes" ? entry.quantity : doseMg(entry),
                        )}
                      </strong>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.noEntries}>
                Your first matching log for this day will appear here.
              </p>
            )}
            <SubjectGoalCheckIn
              data={data}
              day={day}
              subject={seriesSubject(reading.key)}
              onNavigateAway={onNavigate}
            />
            <div className={styles.moreLinks}>
              <Link href={goalHref(reading.key, day)} onNavigate={onNavigate}>
                <ChartNoAxesCombined /> Goal history
              </Link>
              <Link href={`/history/${day}`} onNavigate={onNavigate}>
                {entries.length > 4
                  ? `All ${entries.length} entries`
                  : "Day log"}{" "}
                <ArrowUpRight />
              </Link>
            </div>
          </>
        )}
      </div>
    </article>
  );
}

function loggedProgress(reading: DayGoalReading) {
  if (reading.amount === null) return -1;
  const limit = goalLimit(reading.goal);
  return limit > 0 ? reading.amount / limit : reading.amount > 0 ? Infinity : 1;
}

export function GoalRecap({
  data,
  day,
  rows,
  onNavigate,
  directory = false,
}: {
  data: AppData;
  day: string;
  rows: DayGoalReading[];
  onNavigate?: () => void;
  directory?: boolean;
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
  const { now } = useJournal();
  const { store } = useJournalWorkspace();
  const drafts = useWorkspaceSnapshot(store, (snapshot) => snapshot.drafts);
  const today = now ? dayKey(now, data.settings.timezone) : day;
  const contributions = useMemo(
    () => goalRecapDrafts(data, day, drafts, today),
    [data, day, drafts, today],
  );
  const orderedRows = useMemo(
    () => directory ? rows : [...rows].sort(
      (a, b) => loggedProgress(b) - loggedProgress(a) ||
        a.name.localeCompare(b.name) || a.key.localeCompare(b.key),
    ),
    [rows, directory],
  );
  function renderCard(reading: DayGoalReading) {
    return (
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
        draft={contributions.get(reading.key) ?? noDraftContribution}
        now={now}
        onNavigate={onNavigate}
        directory={directory}
      />
    );
  }
  const headingId = useId();
  return (
    <div
      className={styles.groups}
      style={journalDashboardPaint(data.medications)}
      data-goal-recap
      data-directory={directory || undefined}
    >
      {directory ? (
        rows.length > 0 && <GoalRecapOverview rows={rows} />
      ) : (
        <GoalCheckInHeader day={day} rows={rows} entryCount={dayIntakes(data, day).length} />
      )}
      {!directory && rows.length > 0 && (
        <div className={styles.progressList}>
          {orderedRows.map(renderCard)}
        </div>
      )}
      {directory && [false, true].map((byClass) => {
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
              caption={
                byClass ? (
                  <>
                    <Layers2 />
                    Class goals
                  </>
                ) : (
                  <>
                    <Pill />
                    Medication goals
                  </>
                )
              }
              detail={group.length + (group.length === 1 ? " goal" : " goals")}
            />
            {group.map(renderCard)}
          </section>
        );
      })}
      {!rows.length && (
        <p className={styles.empty}>
          No goals were set for this tracking day. Open Manage goals to choose a
          medication or class and set a daily maximum.
        </p>
      )}
      {!directory && <footer className={styles.recapFooter}>
        <p>One intake can count toward both a medication goal and a category goal. Editing that entry updates both totals. Open Manage goals to review or change a daily maximum.</p>
        <DialogFooterNavigation>
        <DialogFooterLink icon={SlidersHorizontal} href="/goals" onNavigate={onNavigate}>
          Manage goals
        </DialogFooterLink>
      </DialogFooterNavigation>
      </footer>}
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
  if (!target) {
    return <>
      {trigger}
      <ResponsiveDialog open={open} onOpenChange={setOpen}>
        <ResponsiveDialogSurface
          className={`${modalStyles.surface} ${modalStyles.checkInSurface} ${themedStyles.themed} ${styles.dialog} ${styles.allGoals}`}
          finalFocus={() => document.getElementById(id)}
        >
          <span aria-hidden="true" className={styles.headerFades} />
          <div className={modalStyles.scrollBody} data-dialog-scroll>
            <GoalRecap key={day} data={data} day={day} rows={rows} onNavigate={navigateAway} />
          </div>
        </ResponsiveDialogSurface>
      </ResponsiveDialog>
    </>;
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
            {formatDay(day, { weekday: "short", month: "short", day: "numeric" })}
          </time>
        }
        contextDetail={header.detail}
        description={header.description}
      >
        <GoalSubjectDetail data={data} day={day} medication={target.medication} rows={rows} onNavigate={navigateAway} />
      </ResponsiveModal>
    </>
  );
}
