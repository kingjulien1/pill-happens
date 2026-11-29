"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  Flag,
  Flower2,
  Footprints,
  Infinity as InfinityIcon,
  Plus,
  PencilLine,
  Sparkles,
  Sprout,
  Trash2,
} from "lucide-react";
import { PageHeading, PageEmptyState } from "./page-heading";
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
import { GoalReading } from "./goal-progress";
import {
  goalHistory,
  goalTrend,
  goalDayTotal,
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
  return (
    <div className={styles.journey}>
      <section className={styles.hero}>
        <div className={styles.medRow}>
          {subject.category ? (
            <MedicationCategoryIcon
              category={subject.category}
              className="size-8"
            />
          ) : (
            <MedicationIcon
              small
              color={med?.color}
              icon={med?.icon}
              rotation={med?.iconRotation}
            />
          )}
          <div className={styles.identity}>
            <span className={styles.eyebrow}>
              {active
                ? "Current checkpoint"
                : upcoming
                  ? "Next checkpoint"
                  : "Previous checkpoint"}
            </span>
            <h2>
              {subjectHref ? (
                <Link href={subjectHref}>
                  {name}
                  <ArrowUpRight size={15} />
                </Link>
              ) : (
                name
              )}
            </h2>
          </div>
          <MedicationClassBadges medication={med} />
          <button
            type="button"
            className={styles.newGoal}
            onClick={() => onEdit(featured.id)}
          >
            <PencilLine aria-hidden="true" size={14} /> Edit goal
          </button>
        </div>
        {subject.category && (
          <p className={styles.tip}>
            {unit === "intakes"
              ? "Each saved intake of a medication with this class counts once."
              : "Adds the recorded milligrams of medications with this class. This total does not measure equivalent strength."}
          </p>
        )}
        <div className={styles.heroNumbers}>
          <div>
            <strong>{formatDose(goalLimit(featured))}</strong>
            <span>{unitLabel(unit, goalLimit(featured))} daily goal</span>
          </div>
          <span className={styles.pace}>
            {featured.endsOn ? <CalendarDays /> : <InfinityIcon />}
            {featured.endsOn ? "Date range" : "At my pace"}
          </span>
        </div>
        <p className={styles.date}>
          {dated(featured.startsOn)}{" "}
          {featured.endsOn ? "— " + dated(featured.endsOn) : "onward"}
        </p>
        {priorCheckpoint && (
          <p className={styles.targetChange}>
            Previous checkpoint{" "}
            <b>
              {formatDose(goalLimit(priorCheckpoint))}{" "}
              {unitLabel(unit, goalLimit(priorCheckpoint))}
            </b>
            <span>·</span>
            {targetDifference === 0
              ? "Same daily goal"
              : `${formatDose(Math.abs(targetDifference))} ${unitLabel(unit, Math.abs(targetDifference))} ${targetDifference < 0 ? "lower" : "higher"}`}
          </p>
        )}
        {active && (
          <GoalReading
            name="Today so far"
            total={taken}
            unit={unit}
            limit={goalLimit(active)}
          />
        )}
        {featured.note && (
          <blockquote className={styles.note}>
            <Flower2 size={15} />
            <div>
              <strong>Your words</strong>
              <p>{featured.note}</p>
            </div>
          </blockquote>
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
        <header>
          <span className={styles.eyebrow}>
            <Sprout size={14} /> Since you started
          </span>
          <h3>Your longer view</h3>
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
                  </dd>
                  <small>
                    {shortGoalDate(period.start)} – {dated(period.end)}
                  </small>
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
        <header>
          <span className={styles.eyebrow}>
            <Footprints size={14} /> Your checkpoints
          </span>
          <h3>How your goal has changed</h3>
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
              <li key={g.id}>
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
                    <p className={styles.pastNote}>{g.note}</p>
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
                    <Trash2 size={15} />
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
          Keep a checkpoint as long as it fits. A new one takes effect on the
          day you choose.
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
  return (
    <div className={styles.page}>
      <PageHeading
        title="Goals"
        context="At your pace"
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
      >
        See how your intake changes over time. You choose the next checkpoint
        and when it starts.
      </PageHeading>
      {selected ? (
        <>
          {plans.length > 1 && (
            <div className={styles.picker}>
              <label htmlFor="goal-medication">Goal</label>
              <select
                id="goal-medication"
                value={selected.id}
                onChange={(e) =>
                  router.replace(goalHref(e.target.value), { scroll: false })
                }
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.unit}/day
                  </option>
                ))}
              </select>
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
        <PageEmptyState icon={<Sparkles />} title="Start where you are.">
          <p>
            Choose a medication or a medication class. Set a daily goal in
            logged milligrams or number of intakes, then follow it here.
          </p>
          <DialogPrimaryButton
            type="button"
            className="mt-4 w-full"
            leadingIcon={<Sprout />}
            onClick={() => onAdd()}
          >
            Set your first goal
          </DialogPrimaryButton>
        </PageEmptyState>
      )}
    </div>
  );
}
