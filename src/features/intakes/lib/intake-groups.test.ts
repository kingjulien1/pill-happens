import assert from "node:assert/strict";
import test from "node:test";
import type { Intake } from "@/lib/domain";
import { groupIntakes } from "./intake-groups";

const takenAt = Date.parse("2026-10-27T11:00:00.000Z");

function intake(
  id: string,
  offsetMs = 0,
  overrides: Partial<Intake> = {},
): Intake {
  return {
    id,
    medicationId: `medication-${id}`,
    medicationName: `Recorded ${id}`,
    medicationForm: "tablet",
    strengthMg: 1,
    quantity: 1,
    takenAt: new Date(takenAt + offsetMs).toISOString(),
    createdAt: "2026-10-27T12:00:00.000Z",
    note: "",
    ...overrides,
  };
}

function memberIds(entries: readonly Intake[]) {
  return groupIntakes(entries).map((group) =>
    group.entries.map(({ id }) => id),
  );
}

test("empty and single-entry timelines retain their natural shape", () => {
  assert.deepEqual(groupIntakes([]), []);
  const entry = intake("one");
  assert.deepEqual(groupIntakes([entry]), [{ id: "one", entries: [entry] }]);
});

test("all intakes in a day share a stack in taken-time order", () => {
  const first = intake("first");
  const later = intake("later", 6 * 3_600_000);
  const tied = intake("tied", 0, { createdAt: "2026-10-30T12:00:00.000Z" });
  const unknown = intake("unknown", 0, { takenAt: "invalid" });
  assert.deepEqual(memberIds([later, first, tied, unknown]), [
    ["first", "tied", "later", "unknown"],
  ]);
  assert.equal(groupIntakes([later, first])[0].id, "first");
});

test("backdating changes the head without changing recorded entries", () => {
  const existing = intake("existing", 120_000);
  const backfilled = intake("backfilled", 0);
  assert.deepEqual(memberIds([existing, backfilled]), [
    ["backfilled", "existing"],
  ]);
  assert.equal(existing.takenAt, "2026-10-27T11:02:00.000Z");
});

test("sorting and grouping never mutate source arrays or any recorded intake facts", () => {
  const first = Object.freeze(
    intake("first", 0, { strengthMg: 2.5, quantity: 0.5, note: "First note" }),
  );
  const second = Object.freeze(
    intake("second", 1_000, {
      strengthMg: 100,
      quantity: 2,
      note: "Other note",
    }),
  );
  const source = Object.freeze([second, first]);
  const snapshot = structuredClone(source);
  const groups = groupIntakes(source);

  assert.equal(groups.length, 1);
  assert.notEqual(groups[0].entries, source);
  assert.equal(groups[0].entries[0], first);
  assert.equal(groups[0].entries[1], second);
  assert.deepEqual(source, snapshot);
  assert.deepEqual(groups[0].entries, [first, second]);

  // Group containers are independent; changing one cannot alter the input or
  // a later derivation. Original medication snapshots remain the same objects.
  groups[0].entries.pop();
  assert.equal(source.length, 2);
  assert.equal(groupIntakes(source)[0].entries.length, 2);
  assert.deepEqual(source, snapshot);
});
