import assert from "node:assert/strict";
import test from "node:test";
import { countRegisterPeriods } from "./day-register";
test("day register counts individual logs by journal clock, including both repeated autumn hours", () => {
  const entries = [
    "2026-10-24T04:00Z",
    "2026-10-24T10:00Z",
    "2026-10-24T16:00Z",
    "2026-10-25T00:30Z",
    "2026-10-25T01:30Z",
  ].map((takenAt) => ({ takenAt }));
  assert.deepEqual(
    countRegisterPeriods(entries, "Europe/Vienna"),
    [1, 1, 1, 2],
  );
  assert.deepEqual(countRegisterPeriods([], "Europe/Vienna"), [0, 0, 0, 0]);
});
