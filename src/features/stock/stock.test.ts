import test from "node:test";
import assert from "node:assert/strict";
import { emptyData, type Medication, type Intake } from "@/lib/domain";
import { stockList, stockState, type StockRecord } from "./stock";

const med = { id: "m", form: "tablet", strengthMg: 6 } as Medication;
const count: StockRecord = {
  medicationId: "m",
  revision: "v",
  countedAt: "2026-12-29T11:00:30Z",
  counted: 3,
  received: 2,
  form: "tablet",
  strengthMg: 6,
  warnings: true,
  threshold: 3,
  location: "",
  refillOn: "",
  expiresOn: "",
  note: "",
};
const now = Date.parse("2026-12-29T13:00:00Z");
function log(time: string, quantity: number, created = time): Intake {
  return {
    id: time,
    medicationId: med.id,
    strengthMg: 6,
    medicationName: "Sample",
    quantity,
    takenAt: "2026-12-29T" + time + "Z",
    createdAt: "2026-12-29T" + created + "Z",
    note: "",
  };
}
test("a count and delivery reconcile fractional intakes, backfills, edits and undo", () => {
  assert.equal(
    stockState(count, med, [log("11:00:10", 1, "11:01:00")], now).remaining,
    5,
  );
  assert.equal(
    stockState(
      { ...count, form: "pump" },
      { ...med, form: "pump-bottle" },
      [],
      now,
    ).level,
    "recount",
  );
  const past = log("10:30:00", 1, "11:45:00");
  const latest = log("12:20:00", 2.5);
  const logs = [past, latest, log("14:00:00", 1)];
  assert.deepEqual(stockState(count, med, logs, now), {
    remaining: 2.5,
    logged: 2.5,
    level: "low",
  });
  assert.equal(
    stockState(count, med, [past, { ...latest, quantity: 1 }], now).remaining,
    4,
  );
  assert.equal(stockState(count, med, [past], now).remaining, 5);
  assert.equal(
    stockState(count, med, [log("11:00:00", 1, "11:00:45")], now).remaining,
    4,
  );
  assert.equal(
    stockState(count, med, [log("11:00:00", 1, "11:00:01")], now).remaining,
    5,
  );
});
test("do not debit another preparation or surface archived stock in the cupboard", () => {
  const entry = {
    ...log("12:00:00", 2),
    comparisonBasis: { ingredient: "sample", groups: [], strengthMg: 2 },
  };
  assert.equal(stockState(count, med, [entry], now).level, "recount");
  assert.equal(
    stockState(count, med, [{ ...log("12:00:00", 1), stockForm: "drops" }], now)
      .level,
    "recount",
  );
  assert.equal(
    stockState(count, { ...med, form: "drops" }, [], now).level,
    "recount",
  );
  assert.deepEqual(
    stockList(
      {
        ...emptyData(),
        medications: [{ ...med, archived: true }],
        stock: [count],
      },
      now,
    ),
    [],
  );
});

test("stock commands fence concurrent deliveries and reject stale preparations", async () => {
  const { applyStockCommand, stockCommand } =
    await import("@/lib/server/medication-stock");
  const data = { ...emptyData(), medications: [med] };
  const submit = (previous: string | null, action: object, version: string) =>
    applyStockCommand(
      data,
      stockCommand.parse({
        medicationId: med.id,
        form: med.form,
        strengthMg: 6,
        previous,
        action,
      }),
      version,
      count.countedAt,
    );
  submit(
    null,
    {
      kind: "count",
      quantity: 3,
      warnings: false,
      threshold: 2,
      location: "",
      refillOn: "",
      expiresOn: "",
      note: "",
    },
    "one",
  );
  assert.equal(data.stock?.[0].warnings, false);
  submit("one", { kind: "receive", quantity: 2.5 }, "two");
  assert.throws(
    () => submit("one", { kind: "receive", quantity: 2.5 }, "again"),
    /changed elsewhere/,
  );
  assert.equal(data.stock?.[0].received, 2.5);
  data.medications = [{ ...med, strengthMg: 10 }];
  assert.throws(
    () => submit("two", { kind: "receive", quantity: 1 }, "three"),
    /preparation changed/,
  );
  submit("two", { kind: "stop" }, "stopped");
  assert.deepEqual(data.stock, []);
});

test("coverage uses calendar days, including no-use days, and ignores partial days and different preparations", async () => {
  const { stockForecast } = await import("./stock");
  const entry = (date: string, quantity: number): Intake => ({
    ...log("12:00:00", quantity),
    takenAt: date,
  });
  const entries = [
    entry("2026-03-26T14:00:00Z", 1.5),
    // After midnight, still part of the 28th tracking day in Vienna.
    entry("2026-03-29T03:59:00Z", 1.5),
    entry("2026-03-29T04:00:00Z", 10),
    entry("2026-03-30T09:00:00Z", 100),
    { ...entry("2026-03-27T12:00:00Z", 10), stockForm: "drops" as const },
    {
      ...entry("2026-03-27T12:00:00Z", 10),
      comparisonBasis: { ingredient: "", groups: [], strengthMg: 1 },
    },
  ];
  assert.deepEqual(
    stockForecast(med, entries, "2026-03-29", "Europe/Vienna", 4),
    {
      average: 1,
      observed: 3,
      loggedDays: 2,
      daysLeft: 4,
    },
  );
  assert.equal(
    stockForecast(med, entries.slice(0, 1), "2026-03-29", "Europe/Vienna", 4)
      .daysLeft,
    null,
  );
  assert.deepEqual(stockForecast(med, [], "2026-03-29", "Europe/Vienna", 0), {
    average: null,
    observed: 0,
    loggedDays: 0,
    daysLeft: 0,
  });
  assert.deepEqual(
    stockForecast(med, entries, "2026-08-01", "Europe/Vienna", 4),
    { average: 0, observed: 28, loggedDays: 0, daysLeft: null },
  );
});

test("stock projections refresh at local 06:00 and allow opt-in warnings ahead of a unit threshold", async () => {
  const { isStockWarning, stockWarningTitle } = await import("./stock");
  const data = {
    ...emptyData(),
    medications: [med],
    stock: [
      {
        ...count,
        counted: 3,
        received: 0,
        threshold: 0,
        leadDays: 3,
        countedAt: "2026-12-29T21:00:00Z",
      },
    ],
    intakes: [
      { ...log("12:00:00", 2), takenAt: "2026-12-27T12:00:00Z" },
      { ...log("12:00:00", 1), takenAt: "2026-12-29T12:00:00Z" },
    ],
  };
  assert.equal(
    stockList(data, Date.parse("2026-12-30T04:59:00Z"))[0].level,
    "ready",
  );
  const time = Date.parse("2026-12-30T05:00:00Z");
  const row = stockList(data, time)[0];
  assert.equal(row.level, "low");
  assert.equal(row.forecast.daysLeft, 3);
  assert.match(stockWarningTitle(row), /3 days left · 3-day refill lead/);
  assert.ok(isStockWarning(row));
  assert.equal(
    isStockWarning(
      stockList(
        { ...data, stock: [{ ...data.stock[0], warnings: false }] },
        time,
      )[0],
    ),
    false,
  );
  assert.equal(
    stockList(
      { ...data, medications: [{ ...med, archived: true }] },
      time,
      true,
    ).length,
    1,
  );
});

test("older clients preserve capacity, priority and refill lead when saving a recount", async () => {
  const { applyStockCommand, stockCommand } =
    await import("@/lib/server/medication-stock");
  const state = {
    ...emptyData(),
    medications: [med],
    stock: [{ ...count, priority: "high" as const, leadDays: 4, capacity: 24 }],
  };
  applyStockCommand(
    state,
    stockCommand.parse({
      medicationId: med.id,
      form: med.form,
      strengthMg: 6,
      previous: "v",
      action: {
        kind: "count",
        quantity: 15,
        warnings: false,
        threshold: 0,
        location: "",
        refillOn: "",
        expiresOn: "",
        note: "",
      },
    }),
    "two",
    count.countedAt,
  );
  assert.equal(state.stock[0].priority, "high");
  assert.equal(state.stock[0].leadDays, 4);
  assert.equal(state.stock[0].capacity, 24);
});

test("crate fill reflects fractional stock against count plus deliveries; a recount has unknown fill", async () => {
  const { crateFill } = await import("./stockroom-readings");
  const row = stockList(
    { ...emptyData(), medications: [med], stock: [count] },
    now,
  )[0];
  assert.equal(crateFill({ ...row, remaining: 1.25 }), 0.25);
  assert.equal(crateFill({ ...row, remaining: -1 }), 0);
  assert.equal(
    crateFill({
      ...row,
      record: { ...row.record, capacity: 10 },
      remaining: 1.25,
    }),
    0.125,
  );
  assert.equal(
    crateFill({ ...row, record: { ...row.record, capacity: 3 }, remaining: 4 }),
    1,
  );
  assert.equal(crateFill({ ...row, level: "recount" }), null);
});

test("a full crate is a month of estimated supply, independently of bin capacity", async () => {
  const { monthCoverage } = await import("./stockroom-readings");
  const [row] = stockList(
    { ...emptyData(), medications: [med], stock: [count] },
    now,
  );
  const withDays = (daysLeft: number | null) => ({
    ...row,
    forecast: { ...row.forecast, daysLeft },
  });
  assert.equal(monthCoverage(withDays(0)), 0);
  assert.equal(monthCoverage(withDays(15)), 0.5);
  assert.equal(monthCoverage(withDays(29.99)), 29.99 / 30);
  assert.equal(monthCoverage(withDays(30)), 1);
  assert.equal(monthCoverage(withDays(50)), 1);
  assert.equal(monthCoverage(withDays(null)), null);
  assert.equal(monthCoverage({ ...withDays(30), level: "recount" }), null);
});

test("warehouse usage ranks entries independently of units and respects the Vienna 06:00 DST boundary", async () => {
  const { usageReport } = await import("./stockroom-readings");
  const other = { ...med, id: "other", name: "Other", form: "drops" as const };
  const meds = [{ ...med, name: "Sample" }, other];
  const entry = (m: Medication, takenAt: string, quantity: number) => ({
    ...log("12:00:00", quantity),
    medicationId: m.id,
    stockForm: m.form,
    takenAt,
  });
  const logs = [
    entry(med, "2026-03-23T04:59:59Z", 1),
    entry(med, "2026-03-23T05:00:00Z", 0.25),
    entry(med, "2026-03-30T03:59:59Z", 1),
    entry(med, "2026-03-30T04:00:00Z", 4),
    entry(other, "2026-03-27T13:00:00Z", 35),
    { ...entry(med, "2026-03-27T13:00:00Z", 3), strengthMg: 25 },
  ];
  const report = usageReport(meds, logs, "2026-03-30", "Europe/Vienna", 7);
  assert.deepEqual(
    report.activity.map((d) => d.entries),
    [1, 0, 0, 0, 1, 0, 1],
  );
  assert.deepEqual(
    report.ranked.map((r) => [r.med.id, r.entries, r.quantity]),
    [
      ["m", 2, 1.25],
      ["other", 1, 35],
    ],
  );
});

test("category lines place each multi-category crate once and honor historical labels", async () => {
  const { productionLines } = await import("./stockroom-readings");
  const [base] = stockList(
    { ...emptyData(), medications: [med], stock: [count] },
    now,
  );
  const lines = productionLines([
    {
      ...base,
      med: { ...med, id: "both", categories: ["opioid", "benzodiazepine"] },
    },
    { ...base, med: { ...med, id: "old", isOpioid: true } },
    { ...base, med: { ...med, id: "none", isOpioid: true, categories: [] } },
  ]);
  assert.deepEqual(
    lines.map(([label, rows]) => [label, rows.map((r) => r.med.id)]),
    [
      ["Benzodiazepine", ["both"]],
      ["Opioids", ["old"]],
      ["Uncategorized", ["none"]],
    ],
  );
});

test("refill tiers include the lead day and twice the lead, with count and opt-in safeguards", async () => {
  const { stockWarningBand, isStockWarning } = await import("./stock");
  const [base] = stockList(
    {
      ...emptyData(),
      medications: [med],
      stock: [{ ...count, leadDays: 4, threshold: 1 }],
    },
    now,
  );
  const reading = (daysLeft: number | null) => ({
    ...base,
    forecast: { ...base.forecast, daysLeft },
  });
  for (const [days, band] of [
    [3.99, "level-1"],
    [4, "level-2"],
    [4.99, "level-2"],
    [5, "level-3"],
    [8, "level-3"],
    [8.01, null],
    [null, null],
  ] as const) {
    assert.equal(stockWarningBand(reading(days)), band);
    assert.equal(isStockWarning(reading(days)), band !== null);
  }
  assert.equal(stockWarningBand({ ...reading(null), remaining: 1 }), "level-1");
  assert.equal(stockWarningBand({ ...reading(0), level: "empty" }), "empty");
  assert.equal(
    stockWarningBand({ ...reading(null), level: "recount" }),
    "recount",
  );
  assert.equal(
    isStockWarning({ ...reading(1), med: { ...med, archived: true } }),
    false,
  );
  assert.equal(
    isStockWarning({
      ...reading(8),
      record: { ...base.record, warnings: false },
    }),
    false,
  );
});
