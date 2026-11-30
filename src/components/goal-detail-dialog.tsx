"use client";

import Link from "next/link";
import { useMemo, useState, type RefObject } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Flag,
  Footprints,
  Layers2,
  ListOrdered,
  NotebookPen,
  Pill,
} from "lucide-react";
import {
  dayKey,
  doseMg,
  formatDay,
  formatDose,
  toLocalInput,
  type AppData,
  type Intake,
} from "@/lib/domain";
import {
  goalCheckpointResults,
  type DayGoalReading,
} from "@/lib/goal-progress";
import {
  goalHref,
  goalLimit,
  goalUnit,
  unitLabel,
  type GoalUnit,
} from "@/lib/goal-target";
import { INTAKE_ROUTES } from "@/lib/intake-routes";
import { getMedicationCategories } from "@/lib/medication-categories";
import { journalDashboardPaint } from "@/lib/today-control-paint";
import { CheckInCardBorder } from "./check-in-card-border";
import { DailyGoalMeter } from "./daily-goal-meter";
import { DialogFooterNavigation } from "./dialog-footer-navigation";
import { GoalBadge, goalMedicationIcon } from "./goal-progress";
import { GoalChart } from "./goal-chart";
import { GoalOrbit } from "./goal-orbit";
import { JournalDialogSubheading } from "./journal-dialog-subheading";
import { useJournal } from "./journal-provider";
import { MedicationCard } from "./medication-card";
import { MedicationCardDose } from "./medication-card-dose";
import { ResponsiveModal } from "./responsive-modal";
import checkIn from "./daily-check-in.module.css";
import recap from "./day-goals.module.css";
import dashboard from "./goals-page.module.css";
import styles from "./goal-detail-dialog.module.css";

const dated = (day: string) =>
  formatDay(day, { weekday: undefined, month: "short", year: "numeric" });
const measure = (amount: number, unit: GoalUnit) =>
  formatDose(amount) + " " + unitLabel(unit, amount);

function MedicationReferences({
  data,
  reading,
  entries,
  onNavigate,
}: {
  data: AppData;
  reading: DayGoalReading;
  entries: Intake[];
  onNavigate: () => void;
}) {
  const { category } = reading.goal;
  const unit = goalUnit(reading.goal);
  const members = useMemo(() => {
    const contribution = new Map<string, number>();
    for (const row of entries) {
      contribution.set(
        row.medicationId,
        (contribution.get(row.medicationId) ?? 0) +
          (unit === "mg" ? doseMg(row) : 1),
      );
    }
    const meds = category
      ? data.medications.filter((med) =>
          getMedicationCategories(med).includes(category),
        )
      : reading.medication
        ? [reading.medication]
        : [];
    return meds
      .map((med) => ({ med, total: contribution.get(med.id) }))
      .sort(
        (a, b) =>
          (b.total ?? -1) - (a.total ?? -1) ||
          a.med.name.localeCompare(b.med.name),
      );
  }, [data.medications, category, reading.medication, entries, unit]);

  const card = ({ med, total }: (typeof members)[number]) => (
    <div key={med.id} className={styles.reference}>
      <div className={styles.referenceLine}>
        <span>
          {category
            ? total === undefined
              ? "No entry this day"
              : measure(total, unit) + " logged"
            : "Library default"}
        </span>
        <Link
          href={"/medications/" + encodeURIComponent(med.id)}
          onNavigate={onNavigate}
          aria-label={"Open medication page for " + med.name}
        >
          Medication page <ArrowUpRight />
        </Link>
      </div>
      <MedicationCard
        readOnly
        name={med.name}
        medication={{ ...med, icon: goalMedicationIcon(med.name, med.icon) }}
        formPresentation="library"
        data-medication-library-card={med.id}
        trailing={
          <MedicationCardDose
            source="default"
            form={med.form}
            quantity={med.defaultQuantity ?? 1}
            strengthMg={med.strengthMg}
          />
        }
      />
    </div>
  );

  return (
    <section className={styles.section}>
      <header className={styles.sectionHeader}>
        <h3>
          {category ? <Layers2 /> : <Pill />}
          {category ? "Medications in this class" : "Medication"}
        </h3>
        {category && (
          <Link
            href={"/medications/categories/" + category}
            onNavigate={onNavigate}
          >
            Class page <ArrowUpRight />
          </Link>
        )}
      </header>
      {category && members.length > 0 && (
        <p className={styles.help}>
          Cards show the library defaults for medications currently tagged with
          this class. The timeline uses the doses saved in each entry.
        </p>
      )}
      {members[0] ? (
        card(members[0])
      ) : (
        <p className={styles.help}>
          {category
            ? "Your library has no medications tagged with this class."
            : "This medication is no longer in your library. Saved entries still appear below."}
        </p>
      )}
      {members.length > 1 && (
        <details className={styles.disclosure}>
          <summary>
            {members.length - 1} more{" "}
            {members.length === 2 ? "medication" : "medications"}{" "}
            <ChevronDown />
          </summary>
          {members.slice(1).map(card)}
        </details>
      )}
      {category && unit === "mg" && (
        <p className={styles.help}>
          Class totals add recorded milligrams. Different medications can have
          different strengths and effects.
        </p>
      )}
    </section>
  );
}

function DayLedger({
  entries,
  day,
  timezone,
  reading,
  onNavigate,
}: {
  entries: Intake[];
  day: string;
  timezone: string;
  reading: DayGoalReading;
  onNavigate: () => void;
}) {
  const unit = goalUnit(reading.goal),
    limit = goalLimit(reading.goal);
  const rows = useMemo(() => {
    let running = 0;
    const ledger = [];
    for (const entry of [...entries].reverse()) {
      const before = running;
      const mg = doseMg(entry);
      running = Number((before + (unit === "mg" ? mg : 1)).toFixed(8));
      const local = toLocalInput(entry.takenAt, timezone);
      ledger.push({
        entry,
        mg,
        running,
        local,
        milestone:
          running > limit && before <= limit
            ? "First above goal"
            : running === limit && before < limit
              ? "Reached goal"
              : null,
      });
    }
    return ledger;
  }, [entries, unit, limit, timezone]);
  const [all, setAll] = useState(false);
  return (
    <section className={styles.section}>
      <header className={styles.sectionHeader}>
        <h3>
          <ListOrdered /> Intake timeline
        </h3>
        <span>
          {rows.length} {rows.length === 1 ? "entry" : "entries"}
        </span>
      </header>
      {!rows.length ? (
        <p className={styles.help}>
          No matching intake was recorded for this tracking day.
        </p>
      ) : (
        <>
          <div className={styles.ledgerLabels}>
            <span>Time &amp; recorded dose</span>
            <span>Running total</span>
          </div>
          <ol className={styles.ledger}>
            {(all ? rows : rows.slice(0, 5)).map(
              ({ entry, mg, running, local, milestone }) => (
                <li key={entry.id}>
                  <Link
                    href={`/history/${day}?intake=${encodeURIComponent(entry.id)}`}
                    onNavigate={onNavigate}
                  >
                    <time dateTime={entry.takenAt}>
                      {local.slice(-5)}
                      {local.slice(0, 10) !== day && <small>Next day</small>}
                    </time>
                    <span className={styles.entryBody}>
                      <b>{entry.medicationName}</b>
                      <small>
                        {entry.quantity !== 1 &&
                          `${formatDose(entry.quantity)} × ${formatDose(entry.strengthMg)} mg = `}
                        {measure(mg, "mg")}
                        {entry.route &&
                          entry.route !== "unspecified" &&
                          " · " +
                            INTAKE_ROUTES.find((r) => r.value === entry.route)
                              ?.label}
                      </small>
                    </span>
                    <strong
                      className={styles.running}
                      data-over={running > limit}
                    >
                      {measure(running, unit)} <ArrowUpRight />
                    </strong>
                    {milestone && (
                      <small className={styles.milestone}>
                        <Flag />
                        {milestone}
                      </small>
                    )}
                  </Link>
                  {entry.note && (
                    <p className={styles.entryNote}>{entry.note}</p>
                  )}
                </li>
              ),
            )}
          </ol>
          {rows.length > 5 && (
            <button
              type="button"
              className={styles.more}
              aria-expanded={all}
              onClick={() => setAll(!all)}
            >
              {all ? "Show first five" : `Show all ${rows.length} entries`}{" "}
              <ChevronDown />
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Checkpoints({
  checkpoints,
  current,
  unit,
}: {
  checkpoints: ReturnType<typeof goalCheckpointResults>["checkpoints"];
  current: string;
  unit: GoalUnit;
}) {
  return (
    <section className={styles.section}>
      <header className={styles.sectionHeader}>
        <h3>
          <Footprints /> Checkpoint history
        </h3>
        <span>{checkpoints.length} saved</span>
      </header>
      <p className={styles.help}>
        Each checkpoint uses its own daily limit. Unlogged days and the current
        unfinished day are excluded from its figures.
      </p>
      <ol className={styles.checkpoints}>
        {checkpoints.map(
          ({
            goal,
            endsOn,
            replacedOnStart,
            loggedDays,
            withinDays,
            sum,
            low,
            high,
          }) => (
            <li key={goal.id} data-current={goal.id === current}>
              <header className={styles.stepHead}>
                <strong>
                  {measure(goalLimit(goal), unit)} <small>/ day</small>
                </strong>
                <span>
                  {replacedOnStart
                    ? "Replaced on start date"
                    : goal.id === current
                      ? "In effect this day"
                      : "Past checkpoint"}
                </span>
              </header>
              <p className={styles.dates}>
                {dated(goal.startsOn)}
                {endsOn && !replacedOnStart && " – " + dated(endsOn)}
              </p>
              {low !== null && high !== null ? (
                <>
                  <div className={styles.resultBar} aria-hidden="true">
                    {withinDays > 0 && <i style={{ flexGrow: withinDays }} />}
                    {withinDays < loggedDays && (
                      <i
                        data-over
                        style={{ flexGrow: loggedDays - withinDays }}
                      />
                    )}
                  </div>
                  <div className={styles.resultKey}>
                    <span>{withinDays} within / at goal</span>
                    <span>{loggedDays - withinDays} above</span>
                  </div>
                  <dl className={styles.stats}>
                    <div>
                      <dt>Logged days</dt>
                      <dd>{loggedDays}</dd>
                    </div>
                    <div>
                      <dt>Daily average</dt>
                      <dd>{measure(sum / loggedDays, unit)}</dd>
                    </div>
                    <div>
                      <dt>Daily range</dt>
                      <dd>
                        {low === high
                          ? measure(high, unit)
                          : formatDose(low) + "–" + measure(high, unit)}
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                !replacedOnStart && (
                  <p className={styles.help}>
                    No finished days with matching logs in this checkpoint.
                  </p>
                )
              )}
              {goal.note && (
                <blockquote className={styles.note}>
                  <NotebookPen />
                  {goal.note}
                </blockquote>
              )}
            </li>
          ),
        )}
      </ol>
    </section>
  );
}

export function GoalDetailDialog({
  data,
  reading,
  day,
  entries,
  open,
  onOpenChange,
  onClosed,
  returnFocus,
  onNavigate,
}: {
  data: AppData;
  reading: DayGoalReading;
  day: string;
  entries: Intake[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClosed: () => void;
  returnFocus: RefObject<HTMLButtonElement | null>;
  onNavigate: () => void;
}) {
  const { now } = useJournal();
  const today = now ? dayKey(now, data.settings.timezone) : day;
  const { name, key, goal, amount, status } = reading;
  const history = useMemo(
    () => goalCheckpointResults(data, key, day, today),
    [data, key, day, today],
  );
  const firstStep = history.checkpoints.at(-1)?.goal.startsOn ?? day;
  const first =
    history.firstLog && history.firstLog < firstStep
      ? history.firstLog
      : firstStep;
  const [chartEnd, setChartEnd] = useState(day);
  const unit = goalUnit(goal),
    limit = goalLimit(goal);
  const paint = journalDashboardPaint(data.medications);
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(next) => {
        if (!next) onClosed();
      }}
      returnFocus={returnFocus}
      restoreScroll={false}
      showFooterNavigation={false}
      headerVariant="intake"
      surfaceClassName={recap.dialog}
      title={
        <span className={recap.dialogHeading} style={paint}>
          <GoalOrbit />
          <span className={styles.title}>{name}</span>
        </span>
      }
      context={
        <JournalDialogSubheading
          title={goal.category ? "Class goal" : "Medication goal"}
          detail={dated(day)}
        />
      }
      description="Follow the day’s running total, then compare the checkpoints that led here."
    >
      <div className={`${checkIn.form} ${checkIn.intakeHeaderSpacing}`}>
        <div
          className={`${dashboard.theme} ${styles.body}`}
          style={paint}
          data-goal-detail={key}
        >
          <section className={styles.hero} data-status={status}>
            <CheckInCardBorder palette="sky-indigo" />
            <header className={styles.sectionHeader}>
              <h3>Logged this day</h3>
              <GoalBadge status={status} />
            </header>
            <div className={styles.heroNumbers}>
              <strong>
                {amount === null ? "—" : formatDose(amount)}{" "}
                <small>{unitLabel(unit, amount)}</small>
              </strong>
              <span>
                Daily goal <b>{measure(limit, unit)}</b>
              </span>
            </div>
            <DailyGoalMeter
              entries={entries}
              unit={unit}
              limit={limit}
              amount={amount}
            />
            <p>
              {amount === null
                ? "This tracking day has no matching logs yet."
                : amount === limit
                  ? "The recorded total matches this checkpoint."
                  : measure(Math.abs(amount - limit), unit) +
                    (amount > limit ? " above" : " below") +
                    " the daily goal."}
            </p>
          </section>
          <MedicationReferences
            data={data}
            reading={reading}
            entries={entries}
            onNavigate={onNavigate}
          />
          <DayLedger
            reading={reading}
            entries={entries}
            day={day}
            timezone={data.settings.timezone}
            onNavigate={onNavigate}
          />
          <GoalChart
            data={data}
            planKey={key}
            unit={unit}
            today={today}
            latestDay={day}
            end={chartEnd}
            first={first}
            onEndChange={setChartEnd}
            onNavigate={onNavigate}
          />
          <Checkpoints
            checkpoints={history.checkpoints}
            current={goal.id}
            unit={unit}
          />
          <footer className={styles.footer}>
            <Link href={"/history/" + day} onNavigate={onNavigate}>
              <CalendarDays />
              Day log <ArrowUpRight />
            </Link>
            <Link href={goalHref(key, day)} onNavigate={onNavigate}>
              <Flag />
              Goal page <ArrowUpRight />
            </Link>
            <p>Tracking days begin at 06:00 · {data.settings.timezone}</p>
          </footer>
          <DialogFooterNavigation />
        </div>
      </div>
    </ResponsiveModal>
  );
}
