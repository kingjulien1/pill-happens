import test from "node:test";
import assert from "node:assert/strict";
import { emptyData, type Medication } from "@/lib/domain";
import {
  decodeJournalSnapshot,
  encodeJournalSnapshot,
} from "@/lib/journal-snapshot";
import { substanceColors } from "@/features/substances/library";
import {
  migrateSubstances,
  needsSubstanceMigration,
  saveSubstance,
  trackMedicationLinks,
} from "./substance-library";

function medication(
  id: string,
  name: string,
  activeIngredient?: string,
  archived = false,
): Medication {
  return {
    id,
    name,
    activeIngredient,
    archived,
    form: "tablet",
    color: "rose",
    strengthMg: 10,
    createdAt: "2026-01-01T10:00:00Z",
  };
}

test("backfill groups aliases, combination products and benched brands without guessing unknown ingredients", () => {
  const data = emptyData();
  data.medications = [
    medication("a", "Ritalin 10 mg", undefined, true),
    medication("b", "Example", "Methylphenidat + Quetiapin"),
    medication("c", "Unknown"),
  ];
  migrateSubstances(data);
  const records = data.activeSubstances!;
  assert.equal(records.length, 2);
  assert.deepEqual(
    records.find((s) => s.name === "Methylphenidate")?.medicationIds,
    ["a", "b"],
  );
  assert.deepEqual(
    records.find((s) => s.name === "Quetiapine")?.medicationIds,
    ["b"],
  );
  assert(
    records.every(
      (s) =>
        s.source.startsWith("https://") && s.description && s.severity === null,
    ),
  );
  assert.equal(
    new Set(records.map((s) => substanceColors().get(s.color)?.hex)).size,
    2,
  );
  const copy = decodeJournalSnapshot(encodeJournalSnapshot(data));
  assert.equal(needsSubstanceMigration(copy), false);
  migrateSubstances(copy);
  assert.deepEqual(copy.activeSubstances, records);
});

test("medication and substance edits keep both sides of the relationship current", () => {
  const data = emptyData();
  data.medications = [
    medication("a", "Generic", "First"),
    medication("b", "Other", "Second", true),
  ];
  migrateSubstances(data);
  const [first, second] = data.activeSubstances!;
  let sync = trackMedicationLinks(data);
  saveSubstance(
    data,
    { name: "Renamed", medicationIds: ["b"], revision: first.revision },
    first.id,
  );
  sync();
  assert.equal(data.medications[0].activeIngredient, "");
  assert.equal(data.medications[1].activeIngredient, "Renamed / Second");
  assert.deepEqual(
    data.activeSubstances?.map((s) => s.medicationIds),
    [["b"], ["b"]],
  );
  assert.throws(
    () =>
      saveSubstance(
        data,
        { name: "Old edit", revision: first.revision },
        first.id,
      ),
    /changed/,
  );
  assert.throws(() => saveSubstance(data, { name: "Second" }), /already/);
  assert.throws(
    () => saveSubstance(data, { name: "Third", color: second.color }),
    /color pair/,
  );
  sync = trackMedicationLinks(data);
  data.medications.push(medication("c", "New", "renamed"));
  data.medications.splice(1, 1);
  sync();
  assert.deepEqual(
    data.activeSubstances?.map((s) => s.medicationIds),
    [["c"], []],
  );
});

test("name-only creation uses references, while unknown names have optional empty fields", () => {
  const data = emptyData();
  saveSubstance(data, { name: "Methylphenidat" });
  saveSubstance(data, { name: "Private ingredient" });
  assert(data.activeSubstances?.[0].aliases.includes("Methylphenidate"));
  assert.equal(data.activeSubstances?.[1].baseUnit, "");
  saveSubstance(data, { name: "Sildenafil" });
  assert.equal(data.activeSubstances?.[2].severity, "Contraindication");
  assert.throws(
    () => saveSubstance(data, { name: "Methylphenidate" }),
    /already/,
  );
  const sync = trackMedicationLinks(data);
  data.medications.push(medication("a", "Ritalin"));
  sync();
  assert.equal(data.activeSubstances?.length, 3);
  assert.deepEqual(data.activeSubstances?.[0].medicationIds, ["a"]);
});
