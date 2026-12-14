"use client";

import { NoteReferences } from "@/features/journal/note-references";
import { StatisticMeter } from "@/components/statistics/statistic-bar";
import { useMemo, useState, useId, type ReactNode } from "react";
import Link from "next/link";

import {
  ArrowUpRight,
  CalendarDays,
  Flag,
  Quote,
  Footprints,
  ListChecks,
  Info,
  Gauge,
  Infinity as InfinityIcon,
  PencilLine,
  Sprout,
  Trash2,
  FilePenLine,
} from "lucide-react";

import { MedicationIcon } from "@/features/medications/medication-icon";
import { MedicationClassBadges } from "@/features/medications/medication-class-badge";
import { DialogPrimaryButton } from "@/components/buttons/dialog-primary-button";
import {
  goalTargetName,
  goalUnit,
  goalLimit,
  unitLabel,
} from "./lib/goal-target";
import { MedicationCategoryIcon } from "@/features/medications/medication-category-icon";
import { GoalChart } from "./goal-chart";
import { GoalBadge } from "./goal-progress";
import { GoalMeter } from "./goal-meter";
import { DialogSubsection, DialogSubsectionHeader } from "@/components/dialogs/dialog-subsection";
import { CheckInCardBorder } from "@/features/check-ins/check-in-card-border";
import { useVisibleMotion } from "@/hooks/use-visible-motion";

import {
  featuredCheckpoint,
  goalTrend,
  goalDayTotal,
  goalStatus,
  shortGoalDate,
} from "./lib/goal-progress";
import {
  formatDay,
  formatDose,
  goalForDay,
  shiftDayKey,
  type AppData,
  type Goal,
} from "@/lib/domain";
import styles from "./goals-page.module.css";

const dated = (day: string) =>
  formatDay(day, { weekday: undefined, month: "short", year: "numeric" });

function CheckpointNote({ note, day }: { note: string; day: string }) {
  return note.length > 180 ? (
    <details className={styles.fullNote}>
      <summary>Read full note</summary>
      <p className={styles.noteCopy}><NoteReferences value={note} day={day} /></p>
    </details>
  ) : (
    <p className={styles.noteCopy}><NoteReferences value={note} day={day} /></p>
  );
}

export function GoalJourney({
  data,
  planKey,
  today,
  focusDay,
  history,
  actions,
  medicationCard,
  draftSummary,
  intakeDrafts,
  onNavigate,
}: {
  data: AppData;
  planKey: string;
  today: string;
  focusDay: string | null;
  history: Goal[];
  onNavigate?: () => void;
  medicationCard?: ReactNode;
  draftSummary?: { count: number; adjustment: number | null; quantityAdjustment: number | null };
  intakeDrafts?: Record<string, { value: unknown }>;
  actions?: {
    onAdd: (id?: string) => void;
    onEdit: (id: string) => void;
    onRemove: (id: string) => void;
  };
}) {
  const id = useId();
  const [showMethod, setShowMethod] = useState(false);
  const plotId = actions ? "goals-plot" : id + "-plot";
  const heroRef = useVisibleMotion<HTMLElement>(!actions);
  const subject = history[0];
  const med = data.medications.find((m) => m.id === subject.medicationId);
  const unit = goalUnit(subject);
  const name = goalTargetName(subject, med?.name);
  const subjectHref = subject.category
    ? "/medications/categories/" + subject.category
    : med
      ? "/medications/" + encodeURIComponent(med.id)
      : null;
  const day = focusDay ?? today;
  const { phase, goal: featured } = featuredCheckpoint(data, planKey, day, history);
  const active = phase === "current";
  const upcoming = phase === "upcoming";
  const checkpointLabel = active ? "Current checkpoint" : upcoming ? "Upcoming checkpoint" : "Past checkpoint";
  const scopeLabel = subject.category ? "Class" : "Medication";
  const unitTitle = unit === "mg" ? "Dose goal" : "Count goal";
  const current = goalForDay(data, planKey, today);
  const end = focusDay ?? (phase === "ended" ? featured.endsOn ?? today : today);
  const [chartEnd, setChartEnd] = useState<string | null>(null);
  const trend = useMemo(
    () => goalTrend(data, planKey, today),
    [data, planKey, today],
  );
  const start = history[history.length - 1].startsOn;
  const first =
    trend.firstLog && trend.firstLog < start ? trend.firstLog : start;
  const { comparison } = trend;
  const sampleCeiling = comparison
    ? Math.max(comparison.first.average, comparison.recent.average) || 1
    : 1;
  const change = comparison
    ? Number((comparison.recent.average - comparison.first.average).toFixed(2))
    : null;
  const priorCheckpoint = history
    .slice(history.indexOf(featured) + 1)
    .find((goal) => goal.startsOn < featured.startsOn);
  const targetDifference = priorCheckpoint
    ? Number((goalLimit(featured) - goalLimit(priorCheckpoint)).toFixed(8))
    : 0;
  const { amount: taken, count } = goalDayTotal(data, planKey, day);
  const limit = goalLimit(featured);
  const draftAdjustment = unit === "intakes" ? draftSummary?.quantityAdjustment : draftSummary?.adjustment;
  const checkpoint = (
    <section
      className={styles.hero}
      ref={heroRef}
      aria-labelledby={id}
      data-medication-checkpoint={medicationCard ? "" : undefined}
      data-plan-detail={actions ? "" : undefined}
    >
      {!actions && <CheckInCardBorder palette="sky-indigo" />}
      <div className={styles.heroFace}>
        {medicationCard ? (
          <div className={styles.checkpointCard}>{medicationCard}</div>
        ) : (
          <div className={styles.medRow}>
            <span className={styles.subjectIcon}>
              {subject.category ? (
                <MedicationCategoryIcon
                  category={subject.category}
                  className="size-7"
                />
              ) : (
                <MedicationIcon
                  small
                  color={med?.color}
                  icon={med?.icon}
                  rotation={med?.iconRotation}
                />
              )}
            </span>
            <div className={styles.identity}>
              <span className={styles.eyebrow}>
                {actions ? `${scopeLabel} · ${unitTitle}` : checkpointLabel}
              </span>
              {actions ? (
                <h1 id={id}>{name}</h1>
              ) : (
                <h2 id={id}>
                  {subjectHref ? (
                    <Link onNavigate={onNavigate} href={subjectHref} title={name}>
                      {name}
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </Link>
                  ) : name}
                </h2>
              )}
            </div>
            {actions && (
              <button
                type="button"
                className={styles.editGoal}
                aria-label="Edit goal"
                title="Edit goal"
                onClick={() => actions.onEdit(featured.id)}
              >
                <PencilLine aria-hidden="true" size={15} />
                <span>Edit goal</span>
              </button>
            )}
          </div>
        )}
        <dl className={styles.heroNumbers}>
          {active && (
            <div>
              <dt>
                {medicationCard
                  ? "Logged total"
                  : actions
                    ? (day === today ? "Logged today" : "Logged " + shortGoalDate(day))
                    : "Logged this day"}
              </dt>
              <dd>
                {taken === null ? (
                  <span aria-label="No intake logged">—</span>
                ) : (
                  <>
                    {formatDose(taken)} <small>{unitLabel(unit, taken)}</small>
                  </>
                )}
              </dd>
              {medicationCard && draftSummary && (
                <div className={styles.draftTotal}>
                  <span>With draft{draftSummary.count === 1 ? "" : "s"}</span>
                  <strong>{draftAdjustment == null ? "—" : formatDose((taken ?? 0) + draftAdjustment)} <small>{unitLabel(unit, (taken ?? 0) + (draftAdjustment ?? 0))}</small></strong>
                </div>
              )}
            </div>
          )}
          <div>
            <dt>{medicationCard || actions ? "Daily maximum" : "Daily goal"}</dt>
            <dd>
              {formatDose(limit)} <small>{unitLabel(unit, limit)}</small>
            </dd>
          </div>
        </dl>
        {active && <GoalMeter amount={taken} limit={limit} />}
        <div className={styles.heroStatus}>
          <div className={styles.checkpointBadges}>
            {active && <GoalBadge status={goalStatus(taken, limit)} />}
            {actions && !active && (
              <strong className={styles.phase}>
                {upcoming ? "Upcoming checkpoint" : "Ended checkpoint"}
                {day !== today && " as of " + dated(day)}
              </strong>
            )}
            {medicationCard && draftSummary && <span className={styles.draftBadge}><FilePenLine aria-hidden="true" /> Draft saved</span>}
          </div>
          <span className={styles.pace}>
            {medicationCard ? (
              <>{formatDay(featured.startsOn, { weekday: undefined, month: "long", year: undefined })}{featured.endsOn ? " – " + formatDay(featured.endsOn, { weekday: undefined, month: "long", year: undefined }) : " · Onward"}</>
            ) : (
              <>{featured.endsOn ? <CalendarDays /> : <InfinityIcon />}{dated(featured.startsOn)}{featured.endsOn ? " – " + dated(featured.endsOn) : " onward"}</>
            )}
          </span>
        </div>
      </div>
      {(actions || priorCheckpoint || featured.note || med || subject.category) && (
        <div className={styles.heroFoot}>
          {actions && (
            <div className={styles.detailLinks}>
              <a href="#checkpoints" className={styles.subjectLink}>
                <Footprints size={15} /> {history.length} {history.length === 1 ? "checkpoint" : "checkpoints"}
              </a>
              {subjectHref && (
                <Link href={subjectHref} className={styles.subjectLink}>
                  {subject.category ? "Medication class" : "Medication profile"} <ArrowUpRight size={14} />
                </Link>
              )}
            </div>
          )}
          {medicationCard ? (
            <div className={styles.checkpointStats}>
              <span>
                <ListChecks aria-hidden="true" /> <b>{count}</b>{" "}
                {count === 1 ? "log entry" : "log entries"}
              </span>
              {draftSummary ? (
                <span><FilePenLine aria-hidden="true" /> <b>{draftSummary.count}</b> saved {draftSummary.count === 1 ? "draft" : "drafts"}</span>
              ) : taken !== null && count > 0 && (
                <span>
                  <Gauge aria-hidden="true" />{" "}
                  <b>{formatDose(taken / count)}</b>{" "}
                  {unitLabel(unit, taken / count)} per entry
                </span>
              )}
            </div>
          ) : (
            med && <MedicationClassBadges medication={med} />
          )}
          {subject.category && (
            <p className={styles.tip}>
              {unit === "intakes"
                ? "Adds the quantities taken across medications in this class, including partial amounts."
                : "Class totals add logged milligrams across medications without converting their strengths."}
            </p>
          )}
          {priorCheckpoint && (
            <p className={styles.targetChange}>
              Previous goal{" "}
              <b>
                {formatDose(goalLimit(priorCheckpoint))}{" "}
                {unitLabel(unit, goalLimit(priorCheckpoint))}
              </b>
              <span aria-hidden="true">·</span>
              {targetDifference === 0
                ? "Same daily goal"
                : `${formatDose(Math.abs(targetDifference))} ${unitLabel(unit, Math.abs(targetDifference))} ${targetDifference < 0 ? "lower" : "higher"} now`}
            </p>
          )}
          {featured.note && (
            <blockquote className={styles.note}>
              <Quote aria-hidden="true" size={16} />
              <div>
                <strong>Your note</strong>
                <CheckpointNote note={featured.note} day={featured.startsOn} />
              </div>
            </blockquote>
          )}
        </div>
      )}
    </section>
  );
  const longerView = (
    <section className={styles.trend} data-dialog-trend={medicationCard ? "" : undefined} aria-label="Long-term intake trend">
      {!medicationCard && (
        <header className={styles.sectionHeading}>
          <DialogSubsectionHeader
            caption={
              <>
                <Sprout /> Longer view
              </>
            }
            context="Daily averages"
            headingId={id + "-trend"}
          />
        </header>
      )}
      {medicationCard && showMethod && (
        <p className={styles.tip}>
          Each period uses the same number of finished days with a recorded
          intake and an active goal. The comparison uses up to seven days per
          period and skips days without entries.
        </p>
      )}
      {comparison && change !== null ? (
        <>
          <p className={styles.trendLead}>
            {change === 0 ? (
              "Your recorded daily average held steady."
            ) : (
              <>
                Your recorded daily average is{" "}
                <strong>
                  {formatDose(Math.abs(change))}{" "}
                  {unitLabel(unit, Math.abs(change))}{" "}
                  {change < 0 ? "lower" : "higher"}
                </strong>
                .
              </>
            )}
          </p>
          <dl className={styles.samples}>
            {[
              { period: comparison.first, label: "First" },
              { period: comparison.recent, label: "Latest" },
            ].map(({ period, label }) => (
              <div key={label}>
                <dt>
                  {label} {comparison.count} logged days
                </dt>
                <dd>
                  {formatDose(Number(period.average.toFixed(2)))}{" "}
                  {unitLabel(unit, period.average)}
                  <StatisticMeter label={label + " daily average"} value={period.average} maximum={sampleCeiling} height="4px" className={styles.sampleTrack} tone={label === "First" ? "blue" : "fuchsia"} />
                  <small>
                    {shortGoalDate(period.start)} – {dated(period.end)}
                  </small>
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className={styles.tip}>
          {trend.recorded} of 6 logged, finished days available for a first
          comparison. Once there are enough, you’ll see your earlier and more
          recent averages side by side.
        </p>
      )}
    </section>
  );
  return (
    <div className={styles.journey}>
      {medicationCard ? (
        <div className={styles.checkpointSection}>
          <DialogSubsection
            caption="Daily checkpoint"
            context={unit === "mg" ? "Logged dose" : "Quantity taken"}
            detail={
              <span className={styles.checkpointHeadingDetail}>
                {shortGoalDate(today)}
                {subjectHref && (
                  <Link
                    href={subjectHref}
                    onNavigate={onNavigate}
                    aria-label={`Open ${name} medication details`}
                  >
                    <ArrowUpRight size={16} />
                  </Link>
                )}
              </span>
            }
            headingId={id}
            description={`Compare saved ${name} intakes with the maximum set for this tracking day.`}
          >
            <div className={styles.checkpointBody}>{checkpoint}</div>
          </DialogSubsection>
        </div>
      ) : (
        checkpoint
      )}
      <GoalChart
        data={data}
        planKey={planKey}
        unit={unit}
        today={today}
        end={chartEnd ?? end}
        first={first}
        plotId={plotId}
        dialog={Boolean(medicationCard)}
        draftSummary={draftSummary}
        intakeDrafts={intakeDrafts}
        onNavigate={onNavigate}
        onEndChange={setChartEnd}
      />
      {medicationCard ? (
        <>
          <div className={styles.checkpointSection}>
            <DialogSubsection
              caption="Longer view"
              context="Daily averages"
              detail={
                <span className={styles.trendHeadingDetail}>
                  {unit} per logged day
                  <button
                    className={styles.methodButton}
                    type="button"
                    aria-label="How averages are calculated"
                    aria-expanded={showMethod}
                    onClick={() => setShowMethod(!showMethod)}
                  >
                    <Info size={16} />
                  </button>
                </span>
              }
              headingId={id + "-trend"}
              description="Compare your earliest and most recent logged days under this goal."
            >
              {longerView}
            </DialogSubsection>
          </div>
          <hr className={styles.detailRule} />
        </>
      ) : (
        longerView
      )}
      {actions && (
        <section id="checkpoints" className={styles.steps} aria-labelledby="goal-history-title">
          <header className={styles.sectionHeading}>
            <DialogSubsectionHeader
              caption={
                <>
                  <Footprints /> Checkpoints
                </>
              }

              headingId="goal-history-title"
              detail={history.length + " saved"}
            />
          </header>
          <ol>
            {history.map((g, i) => {
              const replacement = history[i - 1];
              const superseded =
                !!replacement &&
                replacement.startsOn <= today &&
                (!g.endsOn || replacement.startsOn <= g.endsOn);
              const visibleEnd =
                replacement &&
                replacement.startsOn > g.startsOn &&
                (!g.endsOn || replacement.startsOn <= g.endsOn)
                  ? shiftDayKey(replacement.startsOn, -1)
                  : g.endsOn;
              const replacedSameDay = replacement?.startsOn === g.startsOn;
              const label = replacedSameDay
                ? "Replaced"
                  : g.id === current?.id
                  ? "Current"
                  : g.startsOn > today
                    ? "Upcoming"
                    : superseded
                      ? "Replaced"
                      : "Ended";
              return (
                <li key={g.id} data-state={label.toLowerCase()}>
                  <i aria-hidden="true" />
                  <div>
                    <div className={styles.stepAmount}>
                      <b>
                        {formatDose(goalLimit(g))}{" "}
                        {unitLabel(unit, goalLimit(g))}
                      </b>
                      <span>{label}</span>
                    </div>
                    <p>
                      {dated(g.startsOn)}
                      {visibleEnd && !replacedSameDay
                        ? " — " + dated(visibleEnd)
                        : ""}
                    </p>
                    {g.note && g.id !== featured.id && (
                      <CheckpointNote note={g.note} day={g.startsOn} />
                    )}
                    {g.startsOn <= today && !replacedSameDay && (
                      <button
                        type="button"
                        className={styles.inline}
                        onClick={() => {
                          setChartEnd(
                            visibleEnd && visibleEnd < today
                              ? visibleEnd
                              : today,
                          );
                          document
                            .getElementById(plotId)
                            ?.scrollIntoView({ block: "nearest" });
                        }}
                      >
                        View period <ArrowUpRight size={12} />
                      </button>
                    )}
                  </div>
                  <div className={styles.stepActions}>
                    <button
                      type="button"
                      className={styles.stepButton}
                      onClick={() => actions.onEdit(g.id)}
                      aria-label={`Edit ${formatDose(goalLimit(g))} ${unitLabel(unit, goalLimit(g))} goal starting ${dated(g.startsOn)}`}
                    >
                      <PencilLine size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={styles.stepButton}
                      aria-label={`Remove ${formatDose(goalLimit(g))} ${unitLabel(unit, goalLimit(g))} goal starting ${dated(g.startsOn)}`}
                      onClick={() => actions.onRemove(g.id)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
          {(subject.category || (med && !med.archived)) && (
            <DialogPrimaryButton
              type="button"
              className="w-full"
              leadingIcon={<Flag />}
              trailingIcon={null}
              onClick={() =>
                actions.onAdd(
                  subject.category || unit === "intakes"
                    ? subject.id
                    : subject.medicationId,
                )
              }
            >
              Add a checkpoint
            </DialogPrimaryButton>
          )}
          <p className={styles.tip}>
            Editing changes a saved checkpoint. Adding one sets a new target
            from the date you choose.
          </p>
        </section>
      )}
    </div>
  );
}
