import assert from "node:assert/strict";
import test from "node:test";
import { emptyData, type Goal } from "@/lib/domain";
import { nextCheckpointStart } from "@/features/goals/lib/checkpoint-dates";
import { addGoal, editGoal } from "./goal-write";

function period(
  id: string,
  startsOn: string,
  endsOn: string | null = null,
): Goal {
  return {
    id,
    category: "opioid",
    dailyLimitMg: 12,
    startsOn,
    endsOn,
    note: "",
    createdAt: "2026-12-01T10:00:00Z",
  };
}

test("successive checkpoints close open predecessors on inclusive dates and keep their identities", () => {
  const state = emptyData();
  const base = period("base", "2026-12-01");
  addGoal(state, base);
  addGoal(state, period("second", "2026-12-02"));
  addGoal(state, period("third", "2027-01-01"));
  assert.deepEqual(
    state.goals.map((g) => [g.id, g.endsOn, g.autoEndsOn]),
    [
      ["base", "2026-12-01", true],
      ["second", "2026-12-31", true],
      ["third", null, undefined],
    ],
  );
  assert.equal(
    nextCheckpointStart(state.goals, base, "2026-12-10"),
    "2027-01-02",
  );
  assert.throws(
    () => addGoal(state, period("overlap", "2026-12-07")),
    /reserved/,
  );
  assert.throws(
    () => addGoal(state, period("duplicate", "2026-12-01")),
    /already starts/,
  );
});

test("backdating fills free gaps while explicit start and end days remain reserved", () => {
  const state = emptyData();
  addGoal(state, period("a", "2026-12-01", "2026-12-07"));
  addGoal(state, period("b", "2026-12-15", "2026-12-20"));
  assert.throws(() => addGoal(state, period("x", "2026-12-07")), /reserved/);
  assert.throws(
    () => addGoal(state, period("x", "2026-12-08", "2026-12-15")),
    /End this one/,
  );
  addGoal(state, period("gap", "2026-12-08"));
  addGoal(state, period("first", "2026-11-25"));
  assert.equal(state.goals.find((g) => g.id === "gap")?.endsOn, "2026-12-14");
  assert.equal(state.goals.find((g) => g.id === "first")?.endsOn, "2026-11-30");
  assert.throws(
    () => editGoal(state, "gap", period("gap", "2026-12-05")),
    /reserved/,
  );
  addGoal(state, {
    ...period("count", "2026-12-01"),
    dailyLimitMg: undefined,
    dailyLimitIntakes: 2,
  });
});
