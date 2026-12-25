import assert from "node:assert/strict";
import test from "node:test";
import type { AppData, Intake } from "@/lib/domain";
import { confirmedIntakeReview } from "./intake-day-review";

test("saved review replays the edited day, shares rule history and preserves the capped deadline", () => {
  const at = "2026-12-20T13:00:00Z";
  const entry: Intake = {
    id: "edited",
    medicationId: "subject",
    medicationName: "Example",
    quantity: 1,
    strengthMg: 10,
    medicationForm: "tablet",
    takenAt: at,
    createdAt: at,
    note: "private",
  };
  const rule = {
    id: "rule",
    scope: "type" as const,
    target: "tablet",
    minutes: 60,
  };
  const data: AppData = {
    medications: [],
    settings: { timezone: "Europe/Vienna" },
    goals: [],
    timingRules: [rule],
    intakes: [
      entry,
      { ...entry, id: "earlier", takenAt: "2026-12-20T12:45:00Z" },
      {
        ...entry,
        id: "related",
        medicationId: "other",
        takenAt: "2026-12-20T12:50:00Z",
      },
      {
        ...entry,
        id: "unrelated",
        medicationId: "third",
        medicationForm: "capsule",
      },
      { ...entry, id: "previous-day", takenAt: "2026-12-20T04:50:00Z" },
    ],
  };
  const { review, lockedUntil, lockLabel } = confirmedIntakeReview(
    data,
    entry,
    rule,
    Date.parse(at),
  );
  assert.deepEqual(
    review.entries.map((row) => [row.medicationId, row.takenAt]),
    [
      ["1", "2026-12-20T12:50:00Z"],
      ["0", "2026-12-20T12:45:00Z"],
    ],
  );
  assert.equal(lockLabel, "Tablet");
  assert.equal(lockedUntil, Date.parse("2026-12-20T14:00:00Z"));
  assert.equal(review.entries[0].lockedUntil, lockedUntil);
  assert.ok(!JSON.stringify(review).includes("private"));
  assert.equal(
    confirmedIntakeReview(data, entry, rule, lockedUntil!).lockedUntil,
    lockedUntil,
  );
});
