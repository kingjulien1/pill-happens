import test from "node:test";
import assert from "node:assert/strict";
import type { Medication } from "@/lib/domain";
import type { Substance } from "@/features/substances/library";
import { intakeReviewScope } from "./intake-review-scope";
import { reviewEntries } from "./intake-day-review";

function med(id: string, extra: Partial<Medication> = {}): Medication {
  return {
    id,
    name: id,
    strengthMg: 1,
    form: "tablet",
    color: "tw-teal-300",
    createdAt: "",
    archived: false,
    ...extra,
  };
}

test("shared categories take precedence, include benched history and count each saved log once", () => {
  const subject = med("a", {
    categories: ["pain-relief"],
    activeIngredient: "Salt",
  });
  const peer = med("b", { categories: ["pain-relief"], archived: true });
  const meds = [subject, peer, med("c", { activeIngredient: "Salt" })];
  const scope = intakeReviewScope({ medications: meds }, "a");
  assert.deepEqual(scope?.members, new Set(["a", "b"]));
  assert.equal(scope?.label, "Pain Relief");
  const entries = meds.map(({ id }) => ({
    id: "log-" + id,
    medicationId: id,
    medicationName: id,
    quantity: 1,
    strengthMg: 1,
    note: "",
    takenAt: "2026-02-02T12:00:00Z",
    createdAt: "2026-02-02T12:00:00Z",
  }));
  assert.deepEqual(
    reviewEntries(entries, "a", "log-a", undefined, scope?.members).map(
      (e) => e.id,
    ),
    ["log-b"],
  );
});

test("shared active substances resolve linked records, aliases and legacy combinations", () => {
  const substance: Substance = {
    id: "s1",
    name: "Sample salt",
    aliases: ["Example"],
    medicationIds: ["a"],
    subcategory: "",
    decimalPrecision: null,
    description: "",
    baseUnit: "",
    severity: null,
    notes: "",
    color: "",
    source: "",
    revision: 1,
  };
  const medications = [
    med("a"),
    med("b", { activeIngredient: "Other / example" }),
    med("c"),
  ];
  const data = { medications, activeSubstances: [substance] };
  assert.deepEqual(intakeReviewScope(data, "a")?.members, new Set(["a", "b"]));
  assert.equal(intakeReviewScope(data, "b")?.label, "Sample salt");
  assert.equal(intakeReviewScope(data, "c"), undefined);
});
