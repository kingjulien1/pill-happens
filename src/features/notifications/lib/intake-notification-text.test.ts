import assert from "node:assert/strict";
import test from "node:test";
import {
  historyIntakeDose,
  intakeNotificationText,
  receiptLineParts,
} from "./intake-notification-text";
import type { NotificationPreviewRecord } from "./notification-change-preview";

const record: Extract<NotificationPreviewRecord, { kind: "intake" }> = {
  kind: "intake",
  name: "Ritalin",
  quantity: 1,
  strengthMg: 10,
  form: "tablet",
  route: "oral",
  takenAt: "2026-11-22T13:39:00Z",
  timeZone: "Europe/Vienna",
};

test("new receipts show the taken time and dose while edits identify the changed field", () => {
  assert.deepEqual(intakeNotificationText({ after: record }), {
    heading: "10 mg recorded for Ritalin.",
    message: "Taken 14:39 · 1 × 10mg · swallowed",
  });
  assert.deepEqual(
    intakeNotificationText({
      before: record,
      after: { ...record, quantity: 0.25, route: "nasal" },
    }),
    {
      heading: "2.5 mg intake updated for Ritalin.",
      message: "Amount: 1 tablet → 0.25 tablets",
    },
  );
});

test("omit missing routes and show the lock deadline only while it is active", () => {
  const saved = {
    ...record,
    route: undefined,
    lockedUntil: Date.parse("2026-11-22T14:00:00Z"),
  };
  assert.equal(receiptLineParts(saved, saved.lockedUntil - 1)?.until, "15:00");
  assert.equal(receiptLineParts(saved, saved.lockedUntil)?.until, "");
  assert.equal(receiptLineParts(saved)?.route, "");
});

test("saved receipts use the current category label and preserve medication-specific locks", () => {
  for (const lockLabel of ["Opiate", "Opioid / Opiate", "Opiods", "Opitate", "Opioids"]) {
    assert.equal(receiptLineParts({ ...record, lockLabel })?.lockLabel, "Opioids");
  }
  assert.equal(receiptLineParts({ ...record, name: "Opiate", lockLabel: "Opiate" })?.lockLabel, "Opiate");
  assert.equal(
    receiptLineParts({ ...record, lockLabel: record.name })?.lockLabel,
    record.name,
  );
});

test("removals and other notification types keep their existing copy", () => {
  assert.equal(intakeNotificationText({}), undefined);
  assert.equal(intakeNotificationText({ before: record }), undefined);
  assert.equal(
    intakeNotificationText({
      after: { kind: "timezone", timeZone: "Europe/Vienna" },
    }),
    undefined,
  );
  assert.equal(
    intakeNotificationText({
      before: { kind: "timezone", timeZone: "Europe/Vienna" },
      after: record,
    }),
    undefined,
  );
});

test("display metadata errors fall back without interrupting a confirmed save", () => {
  for (const patch of [
    { takenAt: "invalid" },
    { timeZone: "Invalid/Zone" },
    { quantity: NaN },
  ])
    assert.equal(
      intakeNotificationText({ after: { ...record, ...patch } }),
      undefined,
    );
});

test("history uses recorded strength and quantity, and preserves text-only archived totals", () => {
  const title = "2.5 mg intake updated for Sample.";
  assert.deepEqual(
    historyIntakeDose(title, "", { quantity: 0.25, strengthMg: 10 }),
    {
      calculation: "0.25 × 10mg",
      amount: "2.5mg",
    },
  );
  assert.deepEqual(
    historyIntakeDose(title, "Taken 16:00 · 0.25 × 10mg · swallowed"),
    {
      calculation: "0.25 × 10mg",
      amount: "2.5mg",
    },
  );
  assert.deepEqual(
    historyIntakeDose(title, "Amount: 1 tablet → 0.25 tablets"),
    {
      calculation: undefined,
      amount: "2.5mg",
    },
  );
  assert.equal(
    historyIntakeDose("Sample removed.", "Taken 16:00 · 1 × 10mg"),
    undefined,
  );
});
