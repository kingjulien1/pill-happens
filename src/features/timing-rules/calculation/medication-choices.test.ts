import test from "node:test";
import assert from "node:assert/strict";
import type { Medication, Intake } from "@/lib/domain";
import { medicationChoices } from "./medication-choices";

const meds = ["a", "b", "c", "d", "e"].map((id) => ({ id }) as Medication);
const logs = (id: string, route: Intake["route"], count: number, day = 1) =>
  Array.from(
    { length: count },
    () =>
      ({
        medicationId: id,
        route,
        takenAt: `2026-12-0${day}T08:00:00Z`,
      }) as Intake,
  );

test("frequent choices keep the leading and close recorded routes; archives and unspecified routes do not set shortcuts", () => {
  const entries = [
    ...logs("a", "oral", 6),
    ...logs("a", "buccal", 4),
    ...logs("a", "other", 3),
    ...logs("a", undefined, 14),
    ...logs("b", "oral", 2),
    ...logs("archived", "nasal", 100),
  ];
  const [a, b, c] = medicationChoices(meds, entries);
  assert.equal(a.count, 27);
  assert.deepEqual(a.routes, [
    { value: "oral", count: 6 },
    { value: "buccal", count: 4 },
  ]);
  assert.deepEqual(b.routes, []);
  assert.deepEqual(c.routes, []);
});
test("upper quartile adapts to the catalog and route ties prefer recent use", () => {
  const entries = [
    ...logs("a", "oral", 5),
    ...logs("a", "nasal", 5, 2),
    ...logs("b", "topical", 9),
    ...logs("c", "buccal", 8),
    ...logs("d", "oral", 4),
    ...logs("e", "oral", 3),
  ];
  const rows = medicationChoices(meds, entries);
  assert.deepEqual(
    rows.map((row) => row.routes.map((r) => r.value)),
    [["nasal", "oral"], ["topical"], [], [], []],
  );
  assert.deepEqual(
    medicationChoices(meds, [
      ...logs("a", "unspecified", 6),
      ...logs("a", "injection", 1),
    ])[0].routes,
    [],
  );
});

test("the picker shares the full index, excludes the edited entry and ignores future locks until Time Taken", async () => {
  const { emptyData } = await import("@/lib/domain");
  const { snapshotTimingIndex, remainingSelectionLock } =
    await import("./selection-locks");
  const at = Date.UTC(2026, 11, 1, 10);
  const state = emptyData();
  state.medications = [{ ...meds[0], form: "tablet" }];
  state.timingRules = [
    { id: "rule", scope: "type", target: "tablet", minutes: 60 },
  ];
  state.intakes = [0, 120].map(
    (minutes, i) =>
      ({
        id: String(i),
        medicationId: "a",
        quantity: 1,
        takenAt: new Date(at + minutes * 60000).toISOString(),
      }) as Intake,
  );
  const index = snapshotTimingIndex(state);
  assert.equal(snapshotTimingIndex(state), index);
  const series = index.forMedication("a");
  assert.equal(remainingSelectionLock(series, at + 30 * 60000), 30 * 60000);
  assert.equal(remainingSelectionLock(series, at + 90 * 60000), 0);
  assert.equal(remainingSelectionLock(series, at + 120 * 60000), 60 * 60000);
  assert.equal(
    remainingSelectionLock(
      snapshotTimingIndex(state, "0").forMedication("a"),
      at,
    ),
    0,
  );
});
