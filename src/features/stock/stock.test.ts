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
