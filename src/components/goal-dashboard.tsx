"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  Flag,
  Quote,
  ChevronDown,
  Layers2,
  Footprints,
  Infinity as InfinityIcon,
  Plus,
  PencilLine,
  Route,
  Sprout,
  Trash2,
} from "lucide-react";
import { PageHeading } from "./page-heading";
import { MedicationIcon } from "./medication-icon";
import { MedicationClassBadges } from "./medication-class-badge";
import { DialogPrimaryButton } from "./dialog-primary-button";
import {
  goalHref,
  goalPlanKey,
  goalTargetName,
  goalUnit,
  goalLimit,
  unitLabel,
} from "@/lib/goal-target";
import { MedicationCategoryIcon } from "./medication-category-icon";
import { GoalChart } from "./goal-chart";
import { GoalBadge } from "./goal-progress";
import { GoalMeter } from "./day-goals";
import { CheckInSectionHeader } from "./check-in-section";
import { CheckInCardBorder } from "./check-in-card-border";
import { useVisibleMotion } from "./use-visible-motion";
import { intakeLaunchFace, intakeLaunchInk } from "@/lib/today-control-paint";
import {
  goalHistory,
  goalTrend,
  goalDayTotal,
  goalStatus,
  shortGoalDate,
} from "@/lib/goal-progress";
import {
  formatDay,
  formatDose,
  goalForDay,
  isValidDayKey,
  shiftDayKey,
  type AppData,
  type Goal,
} from "@/lib/domain";
import styles from "./goals-page.module.css";

const dated = (day: string) =>
  formatDay(day, { weekday: undefined, month: "short", year: "numeric" });

function CheckpointNote({ note }: { note: string }) {
  return note.length > 180 ? (
    <details className={styles.fullNote}>
      <summary>Read full note</summary>
      <p className={styles.noteCopy}>{note}</p>
    </details>
  ) : (
    <p className={styles.noteCopy}>{note}</p>
  );
}

function GoalJourney({
  data,
  planKey,
  today,
  focusDay,
  history,
  onAdd,
  onEdit,
  onRemove,
}: {
  data: AppData;
  planKey: string;
  today: string;
  focusDay: string | null;
  history: Goal[];
  onAdd: (id?: string) => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const heroRef = useVisibleMotion<HTMLElement>(true);
  const subject = history[0];
  const med = data.medications.find((m) => m.id === subject.medicationId);
  const unit = goalUnit(subject);
  const name = goalTargetName(subject, med?.name);
  const subjectHref = subject.category
    ? "/medications/categories/" + subject.category
    : med
      ? "/medications/" + encodeURIComponent(med.id)
      : null;
  const active = goalForDay(data, planKey, today);
  const latestStarted = history.find((g) => g.startsOn <= today);
  const upcoming = history
    .filter(
      (g) =>
        g.startsOn > today &&
        goalForDay(data, planKey, g.startsOn)?.id === g.id,
    )
    .at(-1);
  const featured = active ?? upcoming ?? latestStarted ?? history[0];
  const end =
    focusDay ??
    (!active && !upcoming && latestStarted?.endsOn
      ? latestStarted.endsOn
      : today);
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
  const taken = goalDayTotal(data, planKey, today).amount;
  const limit = goalLimit(featured);
  return (
    <div className={styles.journey}>
      <section
        className={styles.hero}
        ref={heroRef}
        aria-labelledby="goal-subject-name"
      >
        <CheckInCardBorder palette="sky-indigo" />
        <div className={styles.heroFace}>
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
                {active
                  ? "Current checkpoint"
                  : upcoming
                    ? "Upcoming checkpoint"
                    : "Past checkpoint"}
              </span>
              <h2 id="goal-subject-name">
                {subjectHref ? (
                  <Link href={subjectHref} title={name}>
                    {name}
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                ) : (
                  name
                )}
              </h2>
            </div>
            <button
              type="button"
              className={styles.editGoal}
              aria-label="Edit goal"
              title="Edit goal"
              onClick={() => onEdit(featured.id)}
            >
              <PencilLine aria-hidden="true" size={15} />
              <span>Edit goal</span>
            </button>
          </div>
          <dl className={styles.heroNumbers}>
            {active && (
              <div>
                <dt>Logged today</dt>
                <dd>
                  {taken === null ? (
                    <span aria-label="No intake logged">—</span>
                  ) : (
                    <>
                      {formatDose(taken)}{" "}
                      <small>{unitLabel(unit, taken)}</small>
                    </>
                  )}
                </dd>
              </div>
            )}
            <div>
              <dt>Daily goal</dt>
              <dd>
                {formatDose(limit)} <small>{unitLabel(unit, limit)}</small>
              </dd>
            </div>
          </dl>
          {active && <GoalMeter amount={taken} limit={limit} />}
          <div className={styles.heroStatus}>
            {active && <GoalBadge status={goalStatus(taken, limit)} />}
            <span className={styles.pace}>
              {featured.endsOn ? <CalendarDays /> : <InfinityIcon />}
              {dated(featured.startsOn)}
              {featured.endsOn ? " – " + dated(featured.endsOn) : " onward"}
            </span>
          </div>
        </div>
        {(priorCheckpoint || featured.note || med || subject.category) && (
          <div className={styles.heroFoot}>
            {med && <MedicationClassBadges medication={med} />}
            {subject.category && (
              <p className={styles.tip}>
                {unit === "intakes"
                  ? "Each saved intake with this medication class counts once."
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
                  <CheckpointNote note={featured.note} />
                </div>
              </blockquote>
            )}
          </div>
        )}
      </section>
      <GoalChart
        data={data}
        planKey={planKey}
        unit={unit}
        today={today}
        end={chartEnd ?? end}
        first={first}
        onEndChange={setChartEnd}
      />
      <section className={styles.trend} aria-label="Long-term intake trend">
        <header className={styles.sectionHeading}>
          <CheckInSectionHeader
            caption={
              <>
                <Sprout /> Longer view
              </>
            }
            context="Daily averages"
            headingId="goal-trend-title"
          />
        </header>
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
                    <span aria-hidden="true" className={styles.sampleTrack}>
                      <i
                        style={{
                          width: (100 * period.average) / sampleCeiling + "%",
                        }}
                      />
                    </span>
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
      <section className={styles.steps}>
        <header className={styles.sectionHeading}>
          <CheckInSectionHeader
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
              : g.id === active?.id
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
                      {formatDose(goalLimit(g))} {unitLabel(unit, goalLimit(g))}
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
                    <CheckpointNote note={g.note} />
                  )}
                  {g.startsOn <= today && !replacedSameDay && (
                    <button
                      type="button"
                      className={styles.inline}
                      onClick={() => {
                        setChartEnd(
                          visibleEnd && visibleEnd < today ? visibleEnd : today,
                        );
                        document
                          .getElementById("goals-plot")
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
                    onClick={() => onEdit(g.id)}
                    aria-label={`Edit ${formatDose(goalLimit(g))} ${unitLabel(unit, goalLimit(g))} goal starting ${dated(g.startsOn)}`}
                  >
                    <PencilLine size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.stepButton}
                    aria-label={`Remove ${formatDose(goalLimit(g))} ${unitLabel(unit, goalLimit(g))} goal starting ${dated(g.startsOn)}`}
                    onClick={() => onRemove(g.id)}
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
              onAdd(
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
          Editing changes a saved checkpoint. Adding one sets a new target from
          the date you choose.
        </p>
      </section>
    </div>
  );
}

export function GoalDashboard({
  data,
  today,
  onAdd,
  onEdit,
  onRemove,
}: {
  data: AppData;
  today: string;
  onAdd: (id?: string) => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const search = useSearchParams(),
    router = useRouter();
  const plans = useMemo(() => {
    const groups = new Map<string, Goal[]>();
    for (const goal of goalHistory(data.goals)) {
      const group = groups.get(goalPlanKey(goal));
      if (group) group.push(goal);
      else groups.set(goalPlanKey(goal), [goal]);
    }
    const names = new Map(data.medications.map((m) => [m.id, m.name]));
    return Array.from(groups, ([id, history]) => ({
      id,
      history,
      name: goalTargetName(
        history[0],
        names.get(history[0].medicationId ?? ""),
      ),
      unit: goalUnit(history[0]),
      current: !!goalForDay(data, id, today),
    })).sort(
      (a, b) =>
        Number(b.current) - Number(a.current) || a.name.localeCompare(b.name),
    );
  }, [data, today]);

  const selected =
    plans.find(
      (p) => p.id === (search.get("plan") ?? search.get("medication")),
    ) ?? plans[0];
  const day = search.get("day");
  const focusDay = day && isValidDayKey(day) && day <= today ? day : null;
  const face = intakeLaunchFace(data.medications);
  const ink = intakeLaunchInk(face);
  const paint = {
    "--goal-face": face,
    "--goal-ink": ink.darkFace ? "#fff" : "#17121d",
    "--goal-secondary": ink.secondary,
  } as CSSProperties;
  const currentPlans = plans.filter((plan) => plan.current).length;
  return (
    <div className={styles.page} style={paint}>
      <PageHeading
        title="Goals"
        context={
          plans.length
            ? `${currentPlans} current · ${plans.length} ${plans.length === 1 ? "plan" : "plans"}`
            : "At your pace"
        }
        icon={<Sprout />}
        actions={
          selected ? (
            <button
              type="button"
              className={styles.newGoal}
              onClick={() => onAdd()}
            >
              <Plus size={15} /> New goal
            </button>
          ) : undefined
        }
      />
      {selected ? (
        <>
          {plans.length > 1 && (
            <div className={styles.picker}>
              <label htmlFor="goal-medication">
                <Layers2 aria-hidden="true" size={15} /> Viewing
              </label>
              <div className={styles.selectWrap}>
                <select
                  id="goal-medication"
                  value={selected.id}
                  onChange={(e) =>
                    router.replace(
                      goalHref(e.target.value, focusDay ?? undefined),
                      { scroll: false },
                    )
                  }
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.unit}/day
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden="true" size={15} />
              </div>
            </div>
          )}
          <GoalJourney
            key={selected.id + ":" + focusDay}
            data={data}
            planKey={selected.id}
            today={today}
            focusDay={focusDay}
            history={selected.history}
            onAdd={onAdd}
            onEdit={onEdit}
            onRemove={onRemove}
          />
        </>
      ) : (
        <section className={styles.empty} aria-labelledby="first-goal-title">
          <span className={styles.emptyIcon}>
            <Route aria-hidden="true" />
          </span>
          <h2 id="first-goal-title">Set your first checkpoint.</h2>
          <p>
            Choose a medication or class and a daily maximum. Your chart will
            compare it with the intakes you log, one day at a time.
          </p>
          <DialogPrimaryButton
            type="button"
            className="w-full"
            leadingIcon={<Sprout />}
            trailingIcon={null}
            onClick={() => onAdd()}
          >
            Set your first goal
          </DialogPrimaryButton>
        </section>
      )}
    </div>
  );
}
