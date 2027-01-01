import test from "node:test";
import assert from "node:assert/strict";
import { emptyData, type Intake, type Medication } from "@/lib/domain";
import {
  categoryIndex,
  medicationWeek,
  weekForMedication,
} from "./index-readings";

const base: Medication = {
  id: "a",
  name: "Sample",
  strengthMg: 2,
  form: "tablet",
  activeIngredient: "Alpha",
  color: "tw-violet-300",
  categories: ["antidepressant", "sleep-aid"],
  archived: false,
  createdAt: "2026-01-01T10:00:00Z",
};

test("a multi-category slide has one home and is searchable in every assigned category", () => {
  const other: Medication = {
    ...base,
    id: "b",
    categories: [],
    activeIngredient: "Beta",
  };
  const counts = new Map([
    ["a", 7],
    ["b", 8],
  ]);
  const index = categoryIndex([other, base], counts, "all", "");
  assert.deepEqual(
    index.groups.map((g) => [g.id, g.count]),
    [
      ["unassigned", 8],
      ["antidepressant", 7],
    ],
  );
  assert.ok(index.options.includes("sleep-aid"));
  assert.deepEqual(
    categoryIndex([other, base], counts, "sleep-aid", "alpha 2mg").groups[0]
      .medications,
    [base],
  );
});

test("reader uses the 06:00 tracking day and identifies same-name medications independently", () => {
  const data = emptyData();
  data.settings.timezone = "Europe/Vienna";
  const record = (
    id: string,
    medicationId: string,
    takenAt: string,
    strengthMg: number,
  ): Intake => ({
    id,
    medicationId,
    medicationName: "Sample",
    takenAt,
    createdAt: takenAt,
    strengthMg,
    quantity: 3,
    note: "",
    medicationForm: "tablet",
  });
  data.intakes = [
    record("1", "a", "2026-10-25T04:59:59Z", 2),
    record("2", "a", "2026-10-25T05:00:00Z", 2),
    record("3", "a", "2026-10-25T05:01:00Z", 3),
    record("4", "b", "2026-10-25T05:03:00Z", 2),
  ];
  const week = medicationWeek(data, "2026-10-25");
  assert.deepEqual(
    week.map((day) => day.count),
    [0, 0, 0, 0, 0, 1, 3],
  );
  const scoped = weekForMedication(week, "a");
  assert.deepEqual(
    scoped.map((day) => day.count),
    [0, 0, 0, 0, 0, 1, 2],
  );
  assert.deepEqual(
    [...scoped[6].preparations.values()].map((p) => p.strength),
    [2, 3],
  );
  assert.equal(week[6].preparations.size, 3);
  assert.ok(weekForMedication(week, "missing").every((day) => day.count === 0));
});
