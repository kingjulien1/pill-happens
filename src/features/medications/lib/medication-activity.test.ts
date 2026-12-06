import test from "node:test";
import assert from "node:assert/strict";
import type { Intake } from "@/lib/domain";
import {
  indexMedicationActivity,
  medicationActivityWindow,
} from "./medication-activity";

const entries: Intake[] = [
  ["a", "2026-10-25T01:30:00Z", 5],
  ["a", "2026-10-25T05:00:00Z", 2.5],
  ["b", "2026-10-25T17:00:00Z", 100],
  ["a", "2026-10-18T08:00:00Z", 2],
  ["a", "invalid", 12],
].map(([med, time, mg], i) => ({
  id: String(i),
  medicationId: String(med),
  medicationName: String(med),
  strengthMg: Number(mg),
  quantity: 1,
  takenAt: String(time),
  createdAt: String(time),
  note: "",
}));

test("activity windows share the journal's 06:00 cutover across DST and compare full ranges", () => {
  const index = indexMedicationActivity(entries, "Europe/Vienna");
  const slice = medicationActivityWindow(index, "2026-10-25", 7);
  assert.equal(slice.count, 3);
  assert.equal(slice.priorCount, 1);
  assert.equal(slice.loggedDays, 2);
  assert.deepEqual(slice.timeBands, [1, 0, 1, 1]);
  assert.deepEqual(
    [...slice.byMedication],
    [
      ["a", 2],
      ["b", 1],
    ],
  );
  assert.equal(slice.days.at(-2)?.count, 1);
  assert.equal(slice.days.at(-1)?.count, 2);
  assert.equal(slice.loggedMg, null);
  assert.ok(slice.days.every((d) => d.mg === null));
});
test("single-medication charts use entry strengths and distinguish a recorded zero from an empty day", () => {
  const index = indexMedicationActivity(
    [
      ...entries,
      { ...entries[0], strengthMg: 0, takenAt: "2026-10-26T06:00:00Z" },
    ],
    "Europe/Vienna",
    "a",
  );
  const slice = medicationActivityWindow(index, "2026-10-27", 7);
  assert.equal(slice.count, 3);
  assert.equal(slice.loggedMg, 7.5);
  assert.deepEqual(
    slice.days.slice(-3).map((d) => d.mg),
    [2.5, 0, null],
  );
  assert.equal(slice.byMedication.size, 0);
});
