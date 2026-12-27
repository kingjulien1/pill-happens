import assert from "node:assert/strict";
import test from "node:test";
import type { Medication } from "@/lib/domain";
import { orderMedicationList } from "./medication-list";

test("flat medication orders preserve independent cards, category membership and usage rank", () => {
  const base: Medication = {
    id: "a",
    name: "One",
    form: "tablet",
    strengthMg: 2,
    archived: false,
    color: "blue",
    createdAt: "2026-01-01",
    activeIngredient: "Shared",
  };
  const b: Medication = {
    ...base,
    id: "b",
    name: "Another",
    categories: ["sleep-aid", "benzodiazepine"],
  };
  const c: Medication = { ...base, id: "c", categories: ["sleep-aid"] };
  const meds = [base, b, c];
  const lastUse = new Map([
    ["a", 1],
    ["c", 2],
  ]);
  assert.deepEqual(orderMedicationList(meds, "usage", lastUse, "sleep-aid"), [
    b,
    c,
  ]);
  assert.deepEqual(
    orderMedicationList(meds, "usage", lastUse, "benzodiazepine"),
    [b],
  );
  assert.deepEqual(orderMedicationList(meds, "recent", lastUse, "sleep-aid"), [
    c,
    b,
  ]);
  assert.deepEqual(orderMedicationList(meds, "name", lastUse, "sleep-aid"), [
    b,
    c,
  ]);
  assert.deepEqual(orderMedicationList(meds, "name", lastUse), [b, base, c]);
  assert.deepEqual(orderMedicationList(meds, "recent", lastUse), [c, base, b]);
  assert.deepEqual(orderMedicationList(meds, "usage", lastUse), [base, b, c]);
});
