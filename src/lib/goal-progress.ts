import {
  doseMg,
  dayIntakes,
  compareGoalsNewestFirst,
  formatDay,
  goalForDay,
  shiftDayKey,
  recordedIntakeDays,
  totalsForDay,
  type AppData,
  type Goal,
} from "./domain";
import { getMedicationCategories } from "./medication-categories";
import {
  goalLimit,
  goalPlanKey,
  goalTargetName,
  goalUnit,
} from "./goal-target";

export type GoalStatus = "within" | "at" | "above" | "unlogged";

export function goalStatus(total: number | null, limit: number): GoalStatus {
  if (total === null) return "unlogged";
  if (total > limit) return "above";
  return total === limit ? "at" : "within";
}

export const goalLabels: Record<GoalStatus, string> = {
  within: "Within goal",
  at: "At goal",
  above: "Above goal",
  unlogged: "No log yet",
};

const percentFormat = new Intl.NumberFormat("en", {
  style: "percent",
  maximumFractionDigits: 1,
});

export function percentOfGoal(amount: number | null, limit: number) {
  if (amount === null || limit === 0) return null;
  const label = percentFormat.format(amount / limit);
  if (label === "0%" && amount > 0) return "<0.1%";
  if (label === "100%" && amount !== limit)
    return amount < limit ? "<100%" : ">100%";
  return label;
}

/** Each contribution is chronological. A single intake can straddle the goal. */
export function goalMeterSegments(
  contributions: readonly number[],
  limit: number,
) {
  const parts: { tone: "logged" | "over" | "remaining"; value: number }[] = [];
  let remaining = limit;
  for (const value of contributions) {
    const logged = Math.min(remaining, value);
    const over = Number((value - logged).toFixed(8));
    if (logged > 0) parts.push({ tone: "logged", value: logged });
    if (over > 0) parts.push({ tone: "over", value: over });
    remaining = Number((remaining - logged).toFixed(8));
  }
  if (remaining > 0) parts.push({ tone: "remaining", value: remaining });
  return parts;
}

export const shortGoalDate = (day: string) =>
  formatDay(day, { weekday: undefined, month: "short", day: "numeric" });

/** Daily totals by medication and by its current library labels, including benched medications. */
type GoalTotal = { totalMg: number; count: number; medicationName?: string };
const totalIndexes = new WeakMap<
  AppData,
  Map<string, Map<string, GoalTotal>>
>();
const classIndexes = new WeakMap<
  AppData["medications"],
  Map<string, string[]>
>();

function classKeys(data: AppData, medicationId: string) {
  let index = classIndexes.get(data.medications);
  if (!index) {
    index = new Map(
      data.medications.map((m) => [
        m.id,
        getMedicationCategories(m).map((c) => "class:" + c),
      ]),
    );
    classIndexes.set(data.medications, index);
  }
  return index.get(medicationId) ?? [];
}

function goalTotals(data: AppData, day: string) {
  let index = totalIndexes.get(data);
  if (!index) totalIndexes.set(data, (index = new Map()));
  const cached = index.get(day);
  if (cached) return cached;
  const totals = new Map<string, GoalTotal>();
  for (const row of totalsForDay(data, day)) {
    totals.set(row.medicationId, row);
    for (const key of classKeys(data, row.medicationId)) {
      const prev = totals.get(key);
      totals.set(key, {
        count: (prev?.count ?? 0) + row.count,
        totalMg: Number(((prev?.totalMg ?? 0) + row.totalMg).toFixed(8)),
      });
    }
  }
  index.set(day, totals);
  return totals;
}

export function seriesSubject(planKey: string) {
  return planKey.startsWith("count:") ? planKey.slice(6) : planKey;
}

export function goalDayTotal(data: AppData, planKey: string, day: string) {
  const total = goalTotals(data, day).get(seriesSubject(planKey));
  return {
    amount: total
      ? planKey.startsWith("count:")
        ? total.count
        : total.totalMg
      : null,
    count: total?.count ?? 0,
  };
}

function computeDayReadings(data: AppData, day: string) {
  const meds = new Map(data.medications.map((m) => [m.id, m]));
  return Array.from(new Set(data.goals.map(goalPlanKey)))
    .flatMap((key) => {
      const goal = goalForDay(data, key, day);
      if (!goal) return [];
      const medication = goal.medicationId
        ? meds.get(goal.medicationId)
        : undefined;
      const { amount } = goalDayTotal(data, key, day);
      return [
        {
          goal,
          key,
          medication,
          name: goalTargetName(
            goal,
            medication?.name ??
              goalTotals(data, day).get(seriesSubject(key))?.medicationName,
          ),
          amount,
          status: goalStatus(amount, goalLimit(goal)),
        },
      ];
    })
    .sort(
      (a, b) =>
        Number(a.amount === null) - Number(b.amount === null) ||
        a.name.localeCompare(b.name) ||
        a.key.localeCompare(b.key),
    );
}

export type DayGoalReading = ReturnType<typeof computeDayReadings>[number];
const dayReadings = new WeakMap<AppData, Map<string, DayGoalReading[]>>();

export function goalDayReadings(
  data: AppData,
  day: string,
  planKeys?: string[],
) {
  if (!data.goals.length) return [];
  let index = dayReadings.get(data);
  if (!index) dayReadings.set(data, (index = new Map()));
  let rows = index.get(day);
  if (!rows) {
    rows = computeDayReadings(data, day);
    index.set(day, rows);
  }
  if (!planKeys) return rows;
  const keys = new Set(planKeys);
  return rows.filter((row) => keys.has(row.key));
}

export function goalDaySummary(rows: DayGoalReading[]) {
  const above = rows.filter((row) => row.status === "above").length;
  const unlogged = rows.filter((row) => row.status === "unlogged").length;
  const assessed = rows.length - unlogged;
  const within = assessed - above;
  const label = [
    within && within + " within goal",
    above && above + " above",
    unlogged && unlogged + " unlogged",
  ]
    .filter(Boolean)
    .join(" · ");
  return { assessed, within, above, unlogged, label };
}

/** Replace a matching saved entry once, even when changing to a different medication in the same class. */
export function projectedGoalReadings(
  data: AppData,
  day: string,
  medicationId: string,
  draftMg: number,
  editedId?: string,
) {
  if (!data.goals.length) return [];
  const subjects = [medicationId, ...classKeys(data, medicationId)];
  const keys = subjects.flatMap((subject) => [subject, "count:" + subject]);
  const edited = editedId
    ? dayIntakes(data, day).find((e) => e.id === editedId)
    : undefined;
  const editedSubjects = edited
    ? [edited.medicationId, ...classKeys(data, edited.medicationId)]
    : [];
  return goalDayReadings(data, day, keys).map((reading) => {
    const replaces =
      edited && editedSubjects.includes(seriesSubject(reading.key));
    const byCount = goalUnit(reading.goal) === "intakes";
    const previous = replaces ? (byCount ? 1 : doseMg(edited)) : 0;
    const added = byCount ? 1 : draftMg;
    const savedAmount = Number(((reading.amount ?? 0) - previous).toFixed(8));
    const amount = Number((savedAmount + added).toFixed(8));
    return {
      ...reading,
      savedAmount,
      draftAmount: added,
      amount,
      status: goalStatus(amount, goalLimit(reading.goal)),
    };
  });
}

export type ProjectedGoalReading = ReturnType<
  typeof projectedGoalReadings
>[number];

export type GoalChartDay = {
  day: string;
  total: number | null;
  limit: number | null;
  count: number;
};

// Chart windows are bounded. Both lookups reuse the journal's dated indexes.
export function goalWindow(
  data: AppData,
  planKey: string,
  end: string,
  length: number,
): GoalChartDay[] {
  const window: GoalChartDay[] = [];
  let day = end;
  while (window.length < length) {
    const total = goalDayTotal(data, planKey, day);
    const goal = goalForDay(data, planKey, day);
    window.push({
      day,
      total: total.amount,
      count: total.count,
      limit: goal ? goalLimit(goal) : null,
    });
    if (day === "0000-01-01") break;
    day = shiftDayKey(day, -1);
  }
  return window.reverse();
}

export function goalWindowStats(days: GoalChartDay[], today: string) {
  let within = 0,
    assessed = 0,
    recorded = 0,
    sum = 0;
  for (const { day, total, limit } of days) {
    if (day >= today || total === null) continue;
    recorded++;
    sum += total;
    if (limit !== null) {
      assessed++;
      if (goalStatus(total, limit) !== "above") within++;
    }
  }
  return {
    within,
    assessed,
    recorded,
    average: recorded ? sum / recorded : null,
  };
}

export function goalHistory(goals: readonly Goal[]) {
  return [...goals].sort(compareGoalsNewestFirst);
}

/** Checkpoint results as seen from a tracking day. Only finished, recorded days
 * contribute to the statistics. A same-day replacement keeps its history but
 * never inherits its successor's records. */
export function goalCheckpointResults(
  data: AppData,
  planKey: string,
  through: string,
  today: string,
) {
  const history = goalHistory(
    data.goals.filter(
      (goal) => goalPlanKey(goal) === planKey && goal.startsOn <= through,
    ),
  );
  const checkpoints = history.map((goal, index) => {
    const next = history[index - 1];
    const replacedOnStart = next?.startsOn === goal.startsOn;
    const endsOn =
      next && !replacedOnStart && (!goal.endsOn || next.startsOn <= goal.endsOn)
        ? shiftDayKey(next.startsOn, -1)
        : goal.endsOn;
    return {
      goal,
      endsOn,
      replacedOnStart,
      loggedDays: 0,
      withinDays: 0,
      sum: 0,
      low: null as number | null,
      high: null as number | null,
    };
  });
  const byId = new Map(checkpoints.map((row) => [row.goal.id, row]));
  let firstLog: string | null = null;
  for (const day of recordedIntakeDays(data)) {
    if (day > through) break;
    const { amount } = goalDayTotal(data, planKey, day);
    if (amount === null) continue;
    firstLog ??= day;
    if (day >= today) continue;
    const active = goalForDay(data, planKey, day);
    const row = active && byId.get(active.id);
    if (!row) continue;
    row.loggedDays++;
    if (amount <= goalLimit(row.goal)) row.withinDays++;
    row.sum += amount;
    row.low = Math.min(row.low ?? amount, amount);
    row.high = Math.max(row.high ?? amount, amount);
  }
  return { checkpoints, firstLog };
}

/** Two equal, disjoint samples of finished days while a goal was in effect. */
export function goalTrend(data: AppData, planKey: string, today: string) {
  const records: { day: string; amount: number }[] = [];
  let firstLog: string | null = null;
  for (const day of recordedIntakeDays(data)) {
    if (day > today) break;
    const { amount } = goalDayTotal(data, planKey, day);
    if (amount === null) continue;
    firstLog ??= day;
    if (day < today && goalForDay(data, planKey, day))
      records.push({ day, amount });
  }
  const count = Math.min(7, Math.floor(records.length / 2));
  function sample(group: typeof records) {
    return {
      start: group[0].day,
      end: group[group.length - 1].day,
      average: group.reduce((sum, row) => sum + row.amount, 0) / group.length,
    };
  }
  return {
    firstLog,
    recorded: records.length,
    comparison:
      count < 3
        ? null
        : {
            count,
            first: sample(records.slice(0, count)),
            recent: sample(records.slice(-count)),
          },
  };
}
