import assert from "node:assert/strict";
import test from "node:test";
import { emptyData, type AppData, type Medication } from "@/lib/domain";
import { newIntakeFormDraft } from "@/features/intakes/lib/intake-form-draft";
import { goalRecapDrafts } from "./goal-recap-drafts";

const day = "2026-12-07";
const noon = day + "T12:00:00Z";
const tomorrow = "2026-12-08";
const medication: Medication = {
  id: "a",
  name: "A",
  strengthMg: 10,
  form: "tablet",
  color: "blue",
  archived: false,
  categories: ["pain-relief"],
  createdAt: noon,
};
const data: AppData = {
  ...emptyData(),
  settings: { ...emptyData().settings, timezone: "UTC" },
  medications: [medication, { ...medication, id: "b", strengthMg: 20 }],
  intakes: [
    {
      id: "original",
      medicationName: "A",
      medicationId: "a",
      strengthMg: 8,
      quantity: 1.5,
      note: "",
      takenAt: noon,
      createdAt: noon,
    },
  ],
};
const form = newIntakeFormDraft({
  medications: data.medications,
  timezone: "UTC",
  now: new Date(noon),
});
const record = (id: string, quantity: string) => ({
  value: { ...form, medicationId: id, quantity },
});

test("split saved drafts by subject and unit, replacing an edited log at its recorded strength exactly once", () => {
  const rows = goalRecapDrafts(
    data,
    day,
    {
      "intake:edit:original": record("b", "0,75"),
      "intake:new:today": record("a", "1.25"),
      ["intake:reminder:" + day + ":b"]: record("b", "1"),
    },
    day,
  );
  assert.deepEqual(rows.get("a"), {
    replaced: 12,
    drafts: 12.5,
    incomplete: 0,
  });
  assert.deepEqual(rows.get("b"), { replaced: 0, drafts: 35, incomplete: 0 });
  assert.deepEqual(rows.get("class:pain-relief"), {
    replaced: 12,
    drafts: 47.5,
    incomplete: 0,
  });
  assert.deepEqual(rows.get("count:class:pain-relief"), {
    replaced: 1.5,
    drafts: 3,
    incomplete: 0,
  });
  assert.equal(data.intakes[0].quantity, 1.5);
});

test("put a pinned edit on its projected tracking day and keep automatic reminders on their own day", () => {
  const drafts = {
    "intake:edit:original": record("b", "1"),
    "intake:timing": {
      value: { ...form, mode: "pinned", takenAt: tomorrow + "T06:00" },
    },
    ["intake:reminder:" + day + ":a"]: record("a", "1"),
  };
  assert.deepEqual(
    goalRecapDrafts(data, day, drafts, tomorrow).get("class:pain-relief"),
    { replaced: 12, drafts: 10, incomplete: 0 },
  );
  assert.deepEqual(
    goalRecapDrafts(data, tomorrow, drafts, tomorrow).get("class:pain-relief"),
    { replaced: 0, drafts: 20, incomplete: 0 },
  );
  const beforeBoundary = {
    ...drafts,
    "intake:timing": {
      value: { ...form, mode: "pinned", takenAt: tomorrow + "T05:59" },
    },
  };
  assert.equal(
    goalRecapDrafts(data, day, beforeBoundary, tomorrow).get("b")?.drafts,
    20,
  );
});

test("an incomplete edit leaves its original in the log and an orphaned edit cannot add a phantom dose", () => {
  const rows = goalRecapDrafts(
    data,
    day,
    {
      "intake:edit:original": record("a", ""),
      "intake:edit:deleted": record("a", "8"),
      "goal:new": record("a", "2"),
    },
    day,
  );
  assert.deepEqual(rows.get("a"), { drafts: 0, replaced: 0, incomplete: 1 });
});
