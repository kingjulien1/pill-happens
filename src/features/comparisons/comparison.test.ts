import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyData, type Intake, type Medication } from "@/lib/domain";
import {
  basisFor,
  benzoDayReview,
  captureBasis,
  comparisonRows,
  comparisonTotal,
  comparisonLocks,
  referenceRange,
} from "./comparison";
import { journalNotificationDescriptor } from "@/features/notifications/lib/journal-notification-descriptor";
import { checkComparisonLock } from "@/lib/server/comparison-lock";

const med = {
  id: "a",
  name: "A",
  activeIngredient: "Alprazolam",
  categories: ["benzodiazepine"],
  strengthMg: 0.25,
} as Medication;
const entry: Intake = {
  id: "1",
  medicationName: "A",
  medicationId: "a",
  strengthMg: 0.25,
  quantity: 1,
  route: "oral",
  takenAt: "2026-03-29T05:30:00+02:00",
  createdAt: "2026-03-29T05:31:00+02:00",
  note: "",
};
const fixture = () => ({
  ...emptyData(),
  medications: [med],
  intakes: [entry],
  comparisonGoals: [
    { group: "benzodiazepine" as const, limit: 10, reviewLock: true },
  ],
});

test("compare only exact, single ingredients and recorded routes, preserving published ranges", () => {
  const basis = captureBasis(med);
  assert.deepEqual(referenceRange(basis, "benzodiazepine", 1, "oral"), {
    low: 5,
    high: 5,
  });
  for (const route of [undefined, "unspecified", "sublingual"])
    assert.equal(referenceRange(basis, "benzodiazepine", 1, route), null);
  for (const ingredient of ["alprazolam + caffeine", "constructor", ""])
    assert.equal(
      referenceRange({ ...basis, ingredient }, "benzodiazepine", 1, "oral"),
      null,
    );
  assert.deepEqual(
    referenceRange(
      { ...basis, ingredient: "bromazepam", strengthMg: 3 },
      "benzodiazepine",
      1,
      "oral",
    ),
    { low: 5, high: 6 },
  );
  assert.deepEqual(
    referenceRange(
      { ingredient: "quetiapine", groups: ["antipsychotic"], strengthMg: 100 },
      "antipsychotic",
      2,
      "oral",
    ),
    { low: 0.5, high: 0.5 },
  );
});

test("opiate utilisation is restricted to matched single ingredients and remains in DDD", () => {
  const basis = {
    ingredient: "morphine",
    groups: ["opioid"] as "opioid"[],
    strengthMg: 20,
  };
  assert.deepEqual(referenceRange(basis, "opioid", 1, "oral"), {
    low: 0.2,
    high: 0.2,
  });
  assert.equal(
    referenceRange(
      { ...basis, ingredient: "levomethadone" },
      "opioid",
      1,
      "oral",
    ),
    null,
  );
});

test("use the tracking day and original reference basis and expose missing coverage", () => {
  const data = fixture();
  data.intakes = [
    { ...entry, comparisonBasis: captureBasis(med) },
    { ...entry, id: "2", route: "injection" },
  ];
  data.medications = [{ ...med, activeIngredient: "Lorazepam", strengthMg: 1 }];
  const rows = comparisonRows(data, "2026-03-28", "benzodiazepine");
  assert.deepEqual(comparisonTotal(rows), { low: 5, high: 5, missing: 1 });
  assert.deepEqual(
    rows.map((row) => row.legacy),
    [false, true],
  );
  assert.equal(comparisonRows(data, "2026-03-29", "benzodiazepine").length, 0);
});

test("create, edit, incomplete totals and concurrent changes are rechecked at write time", () => {
  const data = fixture();
  const proposed = { ...entry, id: "2" };
  const [warning] = comparisonLocks(data, proposed);
  assert.ok(warning);
  assert.throws(() => checkComparisonLock(data, proposed), /Review/);
  assert.doesNotThrow(() =>
    checkComparisonLock(data, proposed, undefined, [warning.key]),
  );
  assert.doesNotThrow(() => checkComparisonLock(data, entry, entry));
  assert.throws(
    () =>
      checkComparisonLock(
        { ...data, intakes: [...data.intakes, { ...entry, id: "3" }] },
        proposed,
        undefined,
        [warning.key],
      ),
    /Review/,
  );
  assert.throws(
    () =>
      checkComparisonLock(
        data,
        { ...proposed, route: "injection" },
        undefined,
        [warning.key],
      ),
    /Review/,
  );
  assert.deepEqual(
    comparisonLocks({ ...data, comparisonGoals: [] }, proposed),
    [],
  );
});

test("the named oral preparations compare by ingredient and recorded strength across brands and tags", async () => {
  const { benzoDayReview } = await import("./comparison");
  const [ksalol, xanax, lexaurin, apaurin, valium] = [
    ["Ksalol", "alprazolam", 1],
    ["Xanax", "alprazolam", 1],
    ["Lexaurin", "bromazepam", 6],
    ["Apaurin", "diazepam", 10],
    ["Valium", "diazepam", 10],
  ].map(([name, ingredient, strength]) => ({
    ...med,
    id: String(name),
    name: String(name),
    activeIngredient: String(ingredient),
    strengthMg: Number(strength),
    categories: [],
  }));
  const meds = [ksalol, xanax, lexaurin, apaurin, valium];
  const data = {
    ...fixture(),
    medications: meds,
    intakes: meds.map((m) => ({
      ...entry,
      id: m.id,
      medicationId: m.id,
      strengthMg: m.strengthMg,
      comparisonBasis: captureBasis(m),
    })),
  };
  const rows = comparisonRows(data, "2026-03-28", "benzodiazepine");
  assert.deepEqual(comparisonTotal(rows), { low: 70, high: 72, missing: 0 });
  const replacement = benzoDayReview(
    data,
    "2026-03-28",
    captureBasis(xanax),
    0.5,
    "oral",
    xanax.id,
  )!;
  assert.equal(replacement.receipt.count, 5);
  assert.deepEqual(replacement.receipt.total, {
    low: 60,
    high: 62,
    missing: 0,
  });
});

test("per-entry threshold starts a fixed journaling interval using the upper estimate; previews and replay agree", async () => {
  const { timingIndex, assessTiming } =
    await import("../timing-rules/timing-rules");
  const { checkIntakeTiming } = await import("@/lib/server/timing-rules");
  const m = {
    ...med,
    activeIngredient: "bromazepam",
    strengthMg: 6,
    categories: [],
  };
  const at = Date.parse(entry.takenAt);
  const rule = {
    id: "r",
    scope: "category" as const,
    target: "benzodiazepine",
    minutes: 60,
    diazepamThresholdMg: 11,
  };
  const saved = { ...entry, comparisonBasis: captureBasis(m), strengthMg: 6 };
  const data = {
    ...fixture(),
    medications: [m],
    intakes: [saved],
    timingRules: [rule],
  };
  const index = timingIndex(data);
  const series = index.forMedication(m.id);
  assert.equal(series[0].entries[0].clears, at + 3600000);
  const atLater = at + 600000;
  const half = referenceRange(captureBasis(m), "benzodiazepine", 0.5, "oral");
  const partial = assessTiming(series, atLater, 0.5, half);
  assert.equal(partial.projection?.clears, at + 3600000);
  const unknown = assessTiming(series, atLater, 0.5, null);
  assert.equal(unknown.projection?.clears, atLater + 3600000);
  assert.notDeepEqual(unknown.conflicts, partial.conflicts);
  const input = {
    ...saved,
    takenAt: new Date(atLater).toISOString(),
    quantity: 0.5,
  };
  assert.throws(() => checkIntakeTiming(data, input), /override/);
  assert.doesNotThrow(() =>
    checkIntakeTiming(data, input, undefined, partial.conflicts),
  );
  assert.throws(
    () =>
      checkIntakeTiming(
        data,
        { ...input, route: "injection" },
        undefined,
        partial.conflicts,
      ),
    /override/,
  );
  assert.equal(
    assessTiming(series, at + 7200000, 0.5, half).projection,
    undefined,
  );
});

test("historical spelling and recorded routes agree across the receipt, goal, and write-time lock", () => {
  const meds = [
    {
      ...med,
      id: "l",
      name: "Lexaurin",
      activeIngredient: "Bromazepan",
      strengthMg: 6,
    },
    {
      ...med,
      id: "k",
      name: "Ksalol",
      activeIngredient: "Alprazolam",
      strengthMg: 1,
    },
    {
      ...med,
      id: "d",
      name: "Apaurin",
      activeIngredient: "Diazepam",
      strengthMg: 10,
    },
  ];
  for (const route of ["nasal", "oral"] as const) {
    const intakes = meds.map((m, i) => ({
      ...entry,
      id: m.id,
      medicationId: m.id,
      medicationName: m.name,
      route,
      quantity: i === 2 ? 0.85 : 1,
      strengthMg: m.strengthMg,
      comparisonBasis: {
        ...captureBasis(m),
        ingredient: m.activeIngredient.toLowerCase(),
      },
    }));
    const data = { ...fixture(), medications: meds, intakes };
    const edited = intakes[0];
    const basis = basisFor(edited, meds[0]);
    assert.equal(basis.ingredient, "bromazepam");
    assert.equal(edited.comparisonBasis.ingredient, "bromazepan");
    const result = benzoDayReview(
      data,
      "2026-03-28",
      basis,
      1,
      route,
      edited.id,
    )!;
    const expected =
      route === "oral"
        ? { low: 38.5, high: 40.5, missing: 0 }
        : { low: 0, high: 0, missing: 3 };
    assert.deepEqual(result.receipt.total, expected);
    assert.deepEqual(
      comparisonTotal(comparisonRows(data, "2026-03-28", "benzodiazepine")),
      expected,
    );
    assert.equal(result.receipt.count, 3);
    const descriptor = journalNotificationDescriptor.parse({
      version: 1,
      kind: "success",
      heading: "Intake saved",
      message: "",
      dismissible: true,
      details: {
        preview: {
          after: {
            kind: "intake",
            name: edited.medicationName,
            quantity: edited.quantity,
            strengthMg: edited.strengthMg,
            takenAt: edited.takenAt,
            timeZone: data.settings.timezone,
            review: {
              shared: true,
              entries: [],
              medications: [],
              benzo: result.receipt,
            },
          },
        },
      },
    });
    const after = descriptor.details?.preview?.after;
    assert.ok(after?.kind === "intake");
    assert.deepEqual(after.review?.benzo, result.receipt);
    const [warning] = comparisonLocks(data, edited, edited);
    assert.deepEqual(warning.total, expected);
    if (route === "nasal") {
      assert.match(warning.reason!, /Nasal route/);
      assert.equal(result.receipt.exclusions?.length, 2);
    }
    assert.throws(() => checkComparisonLock(data, edited, edited), /Review/);
    assert.doesNotThrow(() =>
      checkComparisonLock(data, edited, edited, [warning.key]),
    );
    data.comparisonGoals[0].limit = 50;
    assert.equal(
      comparisonLocks(data, edited, edited).length,
      route === "nasal" ? 1 : 0,
    );
  }
});
