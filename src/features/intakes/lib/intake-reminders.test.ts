import test from "node:test";
import assert from "node:assert/strict";
import { dayKey, emptyData, type Medication } from "@/lib/domain";
import {
  medicationReminderSchedule,
  pendingIntakeReminders,
  reminderDraftKey,
} from "./intake-reminders";
import { newIntakeFormDraft } from "./intake-form-draft";
import { safeDraftKey, safeRememberedDialog } from "@/lib/journal-drafts";

const med: Medication = {
  id: "m1",
  name: "Sample",
  form: "tablet",
  color: "blue",
  strengthMg: 2,
  defaultQuantity: 0.125,
  createdAt: "2026-01-01T00:00:00Z",
  archived: false,
  reminderTime: "09:00",
};
const zone = "Europe/Vienna";
function visible(
  meds: Medication[],
  timestamp: string,
  entries: [string, string][] = [],
) {
  const now = new Date(timestamp),
    day = dayKey(now, zone);
  const data = {
    ...emptyData(),
    medications: meds,
    intakes: entries.map(([id, takenAt]) => ({
      id: id + takenAt,
      medicationId: id,
      medicationName: id,
      quantity: 1,
      strengthMg: 1,
      createdAt: takenAt,
      takenAt,
      note: "",
    })),
  };
  return pendingIntakeReminders(
    data,
    day,
    now,
    medicationReminderSchedule(meds, day, zone),
  ).map((row) => row.medication.id);
}
test("an opted-in, unlogged medication appears at its cutoff; saved doses, benching and clearing suppress it", () => {
  const second = { ...med, id: "m2", reminderTime: "08:30" };
  const meds = [
    med,
    second,
    { ...med, id: "benched", archived: true },
    { ...med, id: "off", reminderTime: null },
  ];
  assert.deepEqual(visible(meds, "2026-11-28T07:59:59Z"), ["m2"]);
  assert.deepEqual(visible(meds, "2026-11-28T08:00:00Z"), ["m2", "m1"]);
  assert.deepEqual(
    visible(meds, "2026-11-28T08:05:00Z", [
      ["m1", "2026-11-28T05:00:00Z"],
      ["m2", "2026-11-28T04:59:59Z"],
    ]),
    ["m2"],
  );
});
test("after-midnight reminders stay on the earlier tracking day until 06:00", () => {
  const meds = [{ ...med, reminderTime: "01:30" }];
  assert.deepEqual(visible(meds, "2026-11-28T22:00:00Z"), []);
  assert.deepEqual(visible(meds, "2026-11-29T00:30:00Z"), ["m1"]);
  assert.deepEqual(
    visible(meds, "2026-11-29T04:59:00Z", [["m1", "2026-11-28T21:00:00Z"]]),
    [],
  );
  assert.deepEqual(visible(meds, "2026-11-29T05:00:00Z"), []);
});
test("a skipped cutoff appears after the clock jumps and a repeated cutoff stays visible", () => {
  const meds = [{ ...med, reminderTime: "02:45" }];
  assert.deepEqual(visible(meds, "2026-03-29T00:59:00Z"), []);
  assert.deepEqual(visible(meds, "2026-03-29T01:00:00Z"), ["m1"]);
  assert.deepEqual(visible(meds, "2026-10-25T00:44:00Z"), []);
  assert.deepEqual(visible(meds, "2026-10-25T00:45:00Z"), ["m1"]);
  assert.deepEqual(visible(meds, "2026-10-25T01:10:00Z"), ["m1"]);
});
test("a reminder has a separate restorable draft and starts with the exact default amount at the current instant", () => {
  const now = new Date("2026-11-28T13:42:23Z");
  const options = { now, timezone: zone, medications: [med] };
  const draft = newIntakeFormDraft({ ...options, reminderMedication: med });
  assert.equal(draft.medicationId, med.id);
  assert.equal(draft.quantity, "0.125");
  assert.equal(draft.takenAt, "2026-11-28T14:42");
  assert.equal(draft.initialTimestamp, now.toISOString());
  assert.equal(newIntakeFormDraft(options).medicationId, "");
  const dialog = { kind: "intake-new", id: med.id, day: "2026-11-28" };
  assert.equal(safeDraftKey(reminderDraftKey(med.id, dialog.day)), true);
  assert.deepEqual(safeRememberedDialog(dialog, "/"), dialog);
  assert.equal(safeRememberedDialog(dialog, "/history/2026-11-27"), null);
});

test("each reminder tap has its own resumable draft, follows the clock and uses the most logged route", () => {
  const prior = {
    createdAt: "2026-11-25T10:00:00Z",
    id: "a",
    medicationId: med.id,
    medicationName: med.name,
    quantity: 1,
    strengthMg: 2,
    note: "",
    takenAt: "2026-11-25T10:00:00Z",
    route: "nasal" as const,
  };
  const makeDraft = () =>
    newIntakeFormDraft({
      medications: [med],
      reminderMedication: med,
      timezone: zone,
      intakes: [
        prior,
        { ...prior, id: "b" },
        { ...prior, id: "c", takenAt: "2026-11-26T10:00:00Z", route: "oral" },
      ],
    });
  const a = makeDraft(),
    b = makeDraft();
  assert.equal(a.clockMode, "automatic");
  assert.equal(a.route, "nasal");
  assert.equal(a.quantity, "0.125");
  assert.notEqual(a.submissionId, b.submissionId);
  const dialog = { kind: "intake-new", draftSlot: a.submissionId };
  assert.deepEqual(safeRememberedDialog(dialog, "/"), dialog);
});
