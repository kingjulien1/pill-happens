import assert from "node:assert/strict";
import test from "node:test";
import { emptyData, type Goal, type Intake, type Medication } from "./domain";
import {
  goalDayReadings,
  goalCheckpointResults,
  goalDaySummary,
  projectedGoalReadings,
  goalHistory,
  goalDayTotal,
  goalStatus,
  goalMeterSegments,
  percentOfGoal,
  goalWindow,
  goalWindowStats,
  goalTrend,
} from "./goal-progress";

test("goal meter cuts each intake at the daily goal and leaves unused space visible", () => {
  assert.deepEqual(goalMeterSegments([0.1, 0.3, 0.1], 0.3), [
    { tone: "logged", value: 0.1 },
    { tone: "logged", value: 0.2 },
    { tone: "over", value: 0.1 },
    { tone: "over", value: 0.1 },
  ]);
  assert.deepEqual(goalMeterSegments([1, 1], 3), [
    { tone: "logged", value: 1 },
    { tone: "logged", value: 1 },
    { tone: "remaining", value: 1 },
  ]);
  assert.deepEqual(goalMeterSegments([], 0), []);
  assert.deepEqual(goalMeterSegments([2], 0), [{ tone: "over", value: 2 }]);
});

test("daily percentages distinguish missing records, zero goals and rounding near the goal", () => {
  assert.equal(percentOfGoal(null, 30), null);
  assert.equal(percentOfGoal(5, 0), null);
  assert.equal(percentOfGoal(0, 20), "0%");
  assert.equal(percentOfGoal(1, 3), "33.3%");
  assert.equal(percentOfGoal(30, 20), "150%");
  assert.equal(percentOfGoal(99.99, 100), "<100%");
  assert.equal(percentOfGoal(100.01, 100), ">100%");
});

function goal(
  id: string,
  startsOn: string,
  limit: number,
  endsOn: string | null = null,
  medicationId = "a",
): Goal {
  return {
    id,
    medicationId,
    dailyLimitMg: limit,
    startsOn,
    endsOn,
    note: "",
    createdAt: startsOn + "T12:00:00Z",
  };
}
function intake(takenAt: string, mg: number, medicationId = "a"): Intake {
  return {
    id: takenAt + medicationId,
    medicationId,
    medicationName: medicationId,
    strengthMg: mg,
    quantity: 1,
    takenAt,
    createdAt: takenAt,
    note: "",
  };
}

test("checkpoint history uses the effective limit on each finished logged day as of the selected date", () => {
  const data = {
    ...emptyData(),
    goals: [
      goal("original", "2026-10-01", 8),
      goal("a", "2026-10-04", 9),
      goal("b", "2026-10-04", 5, "2026-10-05"),
      goal("current", "2026-10-08", 3),
      goal("future", "2026-10-12", 2),
    ],
    intakes: [
      intake("2026-09-30T12:00:00Z", 3),
      intake("2026-10-02T12:00:00Z", 8),
      intake("2026-10-03T12:00:00Z", 10),
      intake("2026-10-04T12:00:00Z", 0),
      intake("2026-10-06T12:00:00Z", 9),
      intake("2026-10-09T12:00:00Z", 4),
      intake("2026-10-12T12:00:00Z", 7),
    ],
  };
  const current = goalCheckpointResults(data, "a", "2026-10-09", "2026-10-09");
  assert.equal(current.firstLog, "2026-09-30");
  assert.deepEqual(
    current.checkpoints.map((r) => [
      r.goal.id,
      r.loggedDays,
      r.withinDays,
      r.sum,
      r.low,
      r.high,
    ]),
    [
      ["current", 0, 0, 0, null, null],
      ["b", 1, 1, 0, 0, 0],
      ["a", 0, 0, 0, null, null],
      ["original", 2, 1, 18, 8, 10],
    ],
  );
  assert.equal(current.checkpoints[2].replacedOnStart, true);
  assert.equal(current.checkpoints[3].endsOn, "2026-10-03");
  const historical = goalCheckpointResults(
    data,
    "a",
    "2026-10-09",
    "2026-10-20",
  );
  assert.equal(historical.checkpoints[0].loggedDays, 1);
  assert.equal(historical.checkpoints[0].high, 4);
  assert.equal(historical.checkpoints[0].endsOn, null);
  assert.equal(
    goalCheckpointResults(data, "count:a", "2026-10-09", "2026-10-20")
      .checkpoints.length,
    0,
  );
});

test("recaps and charts use the same tracking day, separate medications and apply the effective checkpoint", () => {
  const old = goal("earlier", "2026-10-01", 5);
  const superseded = goal("x", "2026-10-25", 4);
  const newest = goal("z", "2026-10-25", 3, "2026-10-26");
  const other = goal("b", "2026-10-25", 8, null, "b");
  const data = {
    ...emptyData(),
    goals: [old, newest, other, superseded],
    intakes: [
      intake("2026-10-25T04:59:59Z", 4),
      intake("2026-10-25T05:00:00Z", 1.75),
      intake("2026-10-25T06:00:00Z", 1.25),
      intake("2026-10-26T10:00:00Z", 4),
      intake("2026-10-27T09:00:00Z", 7),
    ],
  };
  const days = goalWindow(data, "a", "2026-10-28", 5);
  assert.deepEqual(
    days.map((d) => [d.total, d.limit, d.count]),
    [
      [4, 5, 1],
      [3, 3, 2],
      [4, 3, 1],
      [7, null, 1],
      [null, null, 0],
    ],
  );
  assert.deepEqual(
    goalDayReadings(data, "2026-10-25").map((r) => [
      r.goal.id,
      r.amount,
      r.status,
    ]),
    [
      ["z", 3, "at"],
      ["b", null, "unlogged"],
    ],
  );
  assert.deepEqual(
    goalDayReadings(data, "2026-10-27").map((r) => r.goal.id),
    ["b"],
  );
  assert.deepEqual(goalDaySummary(goalDayReadings(data, "2026-10-25")), {
    within: 1,
    above: 0,
    unlogged: 1,
    assessed: 1,
    label: "1 within goal · 1 unlogged",
  });
  assert.equal(goalHistory([superseded, newest, old])[0].id, newest.id);
  assert.deepEqual(goalWindowStats(days, "2026-10-27"), {
    within: 2,
    assessed: 3,
    recorded: 3,
    average: 11 / 3,
  });
  assert.deepEqual(goalWindowStats(days, "2026-10-29"), {
    within: 2,
    assessed: 3,
    recorded: 4,
    average: 4.5,
  });
});

test("daily totals sum every recorded dose across the tracking night regardless of insertion order", () => {
  const first = {
    ...intake("2026-11-03T07:00:00Z", 0.1),
    createdAt: "2026-11-04T12:00:00Z",
  };
  const second = { ...intake("2026-11-03T14:00:00Z", 0.4), quantity: 0.5 };
  const overnight = intake("2026-11-04T04:59:00Z", 1);
  const nextDay = intake("2026-11-04T05:00:00Z", 10);
  const other = intake("2026-11-03T08:00:00Z", 6, "b");
  const data = {
    ...emptyData(),
    goals: [
      goal("unused", "2026-11-01", 0, null, "0"),
      goal("daily", "2026-11-01", 1),
    ],
    intakes: [second, nextDay, other, first, overnight],
  };
  assert.deepEqual(goalDayTotal(data, "a", "2026-11-03"), {
    amount: 1.3,
    count: 3,
  });
  assert.deepEqual(goalDayTotal(data, "b", "2026-11-03"), {
    amount: 6,
    count: 1,
  });
  assert.deepEqual(
    goalDayReadings(data, "2026-11-03").map((row) => [row.goal.id, row.amount]),
    [
      ["daily", 1.3],
      ["unused", null],
    ],
  );
  assert.deepEqual(goalDayTotal(data, "a", "2026-11-02"), {
    amount: null,
    count: 0,
  });
});

test("a zero goal, an empty day, and a recorded zero remain distinguishable", () => {
  assert.equal(goalStatus(null, 0), "unlogged");
  assert.equal(goalStatus(0, 0), "at");
  assert.equal(goalStatus(0.1, 0), "above");
  assert.equal(goalStatus(0.1, 0.2), "within");
  assert.deepEqual(
    goalWindowStats(
      [{ day: "2026-11-03", total: null, limit: 0, count: 0 }],
      "2026-11-04",
    ),
    { within: 0, assessed: 0, recorded: 0, average: null },
  );
});

test("the longer comparison uses equally sized, disjoint samples of completed goal days", () => {
  const data = {
    ...emptyData(),
    goals: [goal("open", "2026-11-02", 6)],
    intakes: Array.from({ length: 9 }, (_, i) =>
      intake("2026-11-0" + (i + 1) + "T12:00:00Z", 9 - i),
    ),
  };
  const trend = goalTrend(data, "a", "2026-11-09");
  assert.equal(trend.firstLog, "2026-11-01");
  assert.equal(trend.recorded, 7);
  assert.deepEqual(trend.comparison, {
    count: 3,
    first: { start: "2026-11-02", end: "2026-11-04", average: 7 },
    recent: { start: "2026-11-06", end: "2026-11-08", average: 3 },
  });
  assert.equal(goalTrend(data, "a", "2026-11-07").comparison, null);
});

test("a chart near the first representable calendar day keeps the available days", () => {
  assert.deepEqual(
    goalWindow(emptyData(), "a", "0000-01-02", 14).map((row) => row.day),
    ["0000-01-01", "0000-01-02"],
  );
});

test("class goals count matching entries once and keep raw milligrams and personal checkpoints independent", () => {
  const data = emptyData();
  const day = "2026-11-03";
  const common = {
    startsOn: day,
    endsOn: null,
    note: "",
    createdAt: day + "T07:00:00Z",
  };
  const med: Medication = {
    id: "a",
    name: "First",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
    archived: false,
    createdAt: common.createdAt,
  };
  data.medications = [
    { ...med, isBenzodiazepine: true },
    {
      ...med,
      id: "b",
      name: "Second",
      archived: true,
      categories: ["benzodiazepine", "sleep-aid", "benzodiazepine"],
    },
    { ...med, id: "c", name: "Other", categories: ["stimulant"] },
  ];
  data.goals = [
    {
      ...common,
      id: "classCount",
      category: "benzodiazepine",
      dailyLimitIntakes: 2,
    },
    { ...common, id: "classMg", category: "benzodiazepine", dailyLimitMg: 3 },
    { ...common, id: "own", medicationId: "a", dailyLimitMg: 1 },
    { ...common, id: "count", medicationId: "a", dailyLimitIntakes: 0 },
    {
      ...common,
      id: "newer",
      category: "benzodiazepine",
      dailyLimitIntakes: 1,
      startsOn: "2026-11-04",
    },
  ];
  const first = { ...intake(day + "T07:00:00Z", 0.25), quantity: 2 };
  const overnight = intake("2026-11-04T04:59:59Z", 2, "b");
  data.intakes = [
    overnight,
    first,
    intake(day + "T15:00:00Z", 9, "c"),
    intake("2026-11-04T05:00:00Z", 1),
  ];
  const rows = goalDayReadings(data, day);
  assert.deepEqual(
    Object.fromEntries(rows.map((r) => [r.goal.id, [r.amount, r.status]])),
    {
      classCount: [2, "at"],
      classMg: [2.5, "within"],
      own: [0.5, "within"],
      count: [1, "above"],
    },
  );
  const counts = goalWindow(
    data,
    "count:class:benzodiazepine",
    "2026-11-04",
    2,
  );
  const masses = goalWindow(data, "class:benzodiazepine", "2026-11-04", 2);
  assert.deepEqual(
    counts.map((r) => [r.total, r.limit]),
    [
      [2, 2],
      [1, 1],
    ],
  );
  assert.deepEqual(
    masses.map((r) => [r.total, r.limit]),
    [
      [2.5, 3],
      [1, 3],
    ],
  );
  const project = (medId: string, editedId?: string) =>
    Object.fromEntries(
      projectedGoalReadings(data, day, medId, 4, editedId).map((r) => [
        r.goal.id,
        r.amount,
      ]),
    );
  assert.deepEqual(project("a"), {
    classCount: 3,
    classMg: 6.5,
    own: 4.5,
    count: 2,
  });
  assert.deepEqual(project("a", overnight.id), {
    classCount: 2,
    classMg: 4.5,
    own: 4.5,
    count: 2,
  });
  assert.deepEqual(project("a", first.id), {
    classCount: 2,
    classMg: 6,
    own: 4,
    count: 1,
  });
  // The preview bar splits other saved entries from this draft, including a
  // replacement that switches medications within the same class.
  const breakdown = (editedId?: string) =>
    Object.fromEntries(
      projectedGoalReadings(data, day, "a", 4, editedId).map((row) => [
        row.goal.id,
        [row.savedAmount, row.draftAmount],
      ]),
    );
  assert.deepEqual(breakdown(), {
    classCount: [2, 1],
    classMg: [2.5, 4],
    own: [0.5, 4],
    count: [1, 1],
  });
  assert.deepEqual(breakdown(overnight.id), {
    classCount: [1, 1],
    classMg: [0.5, 4],
    own: [0.5, 4],
    count: [1, 1],
  });
  assert.deepEqual(breakdown(first.id), {
    classCount: [1, 1],
    classMg: [2, 4],
    own: [0, 4],
    count: [0, 1],
  });
  assert.equal(
    goalDayReadings({ ...data, intakes: [] }, day).every(
      (r) => r.status === "unlogged",
    ),
    true,
  );
  const retagged = {
    ...data,
    medications: data.medications.map((m) =>
      m.id === "a" ? { ...m, categories: [] } : m,
    ),
  };
  assert.equal(
    goalDayReadings(retagged, day).find((r) => r.goal.id === "classCount")
      ?.amount,
    1,
  );
});
