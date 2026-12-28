import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyData, type Intake, type Medication } from "@/lib/domain";
import {
  captureBasis,
  comparisonRows,
  comparisonTotal,
  comparisonLocks,
  referenceRange,
} from "./comparison";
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
