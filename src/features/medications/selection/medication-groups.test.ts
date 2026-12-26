import assert from "node:assert/strict";
import test from "node:test";
import type { Medication } from "@/lib/domain";
import { groupLibrary } from "./medication-groups";

test("group shared categories and ingredients once, including legacy and uncategorized medications", () => {
  const base: Medication = {
    id: "a",
    name: "One",
    form: "tablet",
    strengthMg: 2,
    archived: false,
    color: "blue",
    createdAt: "2026-01-01",
    isOpioid: true,
    activeIngredient: "Ingredient A",
  };
  const second: Medication = {
    ...base,
    id: "b",
    categories: ["opioid", "pain-relief"],
    activeIngredient: " ingredient  A ",
  };
  const third: Medication = {
    ...base,
    id: "c",
    categories: [],
    activeIngredient: "Ingredient A",
  };
  const fourth: Medication = {
    ...base,
    id: "d",
    categories: [],
    activeIngredient: "",
  };
  const meds = [base, second, third, fourth];
  const library = groupLibrary(meds);
  assert.equal(library[0].category, "Opiate");
  assert.deepEqual(library[0].ingredients[0].medications, [base, second]);
  assert.deepEqual(library[1].singles, [third, fourth]);
  assert.deepEqual(groupLibrary(meds, true)[0].ingredients[0].medications, [
    base,
    second,
    third,
  ]);
});
