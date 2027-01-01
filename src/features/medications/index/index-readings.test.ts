import test from "node:test";
import assert from "node:assert/strict";
import type { Medication } from "@/lib/domain";
import { categoryIndex } from "./index-readings";

const base: Medication = {
  id: "a",
  name: "Alpine",
  strengthMg: 2,
  form: "tablet",
  color: "sky",
  categories: ["antidepressant", "sleep-aid"],
  archived: false,
  createdAt: "2026-01-01",
};
const second: Medication = {
  ...base,
  id: "b",
  name: "Beryl",
  categories: [],
  archived: true,
};
const recent: Medication = {
  ...base,
  id: "c",
  name: "Cedar",
  categories: ["sleep-aid"],
};
const meds = [base, second, recent];
const counts = new Map([
  ["a", 7],
  ["b", 4],
]);
const dates = new Map([
  ["b", 100],
  ["c", 400],
]);
test("full library includes archived, uncategorized and multi-category medications exactly once", () => {
  const all = categoryIndex(meds, counts, dates, "all", "usage");
  assert.deepEqual(
    all.groups.map((g) => g.id),
    ["antidepressant", "unassigned", "sleep-aid"],
  );
  assert.deepEqual(
    categoryIndex(meds, counts, dates, "sleep-aid", "recent").groups[0]
      .medications,
    [recent, base],
  );
  assert.deepEqual(
    categoryIndex(meds, counts, dates, "all", "recent").groups.map((g) => g.id),
    ["sleep-aid", "unassigned", "antidepressant"],
  );
  assert.deepEqual(
    categoryIndex(meds, counts, dates, "all", "name").groups.map((g) => g.id),
    ["antidepressant", "sleep-aid", "unassigned"],
  );
});
