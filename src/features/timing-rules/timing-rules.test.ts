import assert from "node:assert/strict";
import test from "node:test";
import { emptyData, type Intake, type Medication } from "@/lib/domain";
import {
  checkIntakeTiming,
  saveTimingRule,
  timingRuleInput,
} from "@/lib/server/timing-rules";
import { intakeEditMutation } from "@/lib/server/intake-edit";
import {
  assessTiming,
  timingBadges,
  timingIndex,
  type TimingRule,
} from "./timing-rules";

const start = Date.parse("2026-10-25T00:45:00Z");
const instant = (minutes: number) =>
  new Date(start + minutes * 60_000).toISOString();
const medication = (id: string, form: Medication["form"]): Medication => ({
  id,
  name: id,
  form,
  color: "violet",
  strengthMg: 1,
  archived: false,
  createdAt: instant(0),
});
const intake = (id: string, med: string, minutes: number): Intake => ({
  id,
  medicationId: med,
  medicationName: med,
  takenAt: instant(minutes),
  createdAt: instant(200),
  note: "",
  quantity: 1,
  strengthMg: 1,
});
function fixture() {
  const data = emptyData();
  data.medications = [
    { ...medication("a", "tablet"), categories: ["opioid"] },
    { ...medication("b", "drops"), isOpioid: true },
    medication("c", "tablet"),
  ];
  data.timingRules = [
    { id: "one", scope: "medication", target: "a", minutes: 60 },
    { id: "two", scope: "type", target: "tablet", minutes: 20 },
    { id: "three", scope: "category", target: "opioid", minutes: 30 },
  ];
  data.intakes = [
    intake("b1", "b", 50),
    intake("c1", "c", 15),
    intake("a1", "a", 0),
  ];
  return data;
}
test("each scope uses its latest matching taken time and the last expiry wins across scopes and clock changes", () => {
  const data = fixture();
  const index = timingIndex(data);
  const inspect = (minutes: number) =>
    assessTiming(index.forMedication("a"), start + minutes * 60_000);
  assert.equal(inspect(59).prior?.entry.id, "b1");
  assert.equal(inspect(59).prior?.rule.id, "three");
  assert.equal(inspect(79.9999).blocked, true);
  assert.equal(inspect(80).blocked, false);
  assert.equal(
    assessTiming(index.forMedication("c"), start + 35 * 60_000).blocked,
    false,
  );
  const badges = timingBadges(index);
  assert.equal(badges.get("a1")?.clears, start + 80 * 60_000);
  assert.deepEqual([...badges.keys()].sort(), ["a1", "b1", "c1"]);
  data.intakes = [intake("a2", "a", 120), ...data.intakes];
  const after = timingBadges(timingIndex(data));
  assert.deepEqual([...after.keys()], ["a2"]);
  assert.equal(after.get("a2")?.rule.minutes, 60);
});
test("backfills and moves respect both neighbors; original records can still be corrected", () => {
  const data = fixture();
  data.intakes = [intake("early", "a", 0), intake("late", "a", 130)];
  const record = (n: number) => ({ medicationId: "a", takenAt: instant(n) });
  assert.throws(() => checkIntakeTiming(data, record(59)), /requires/);
  assert.doesNotThrow(() => checkIntakeTiming(data, record(60)));
  assert.doesNotThrow(() => checkIntakeTiming(data, record(70)));
  assert.throws(() => checkIntakeTiming(data, record(71)), /requires/);
  assert.throws(() => checkIntakeTiming(data, record(130)), /requires/);
  assert.doesNotThrow(() =>
    checkIntakeTiming(data, record(130), data.intakes[1]),
  );
  data.intakes.push(intake("existing-conflict", "b", 129));
  const edits = { ...data.intakes[1], quantity: 2 };
  const replacement = { id: "replacement", createdAt: instant(200) };
  intakeEditMutation("late", edits, replacement).mutate(data);
  assert.equal(data.intakes[1].quantity, 2);
  assert.throws(
    () =>
      intakeEditMutation(
        "late",
        { ...edits, medicationId: "b" },
        replacement,
      ).mutate(data),
    /requires/,
  );
  assert.equal(data.intakes[1].id, "late");
});
test("legacy journals and unmatched medications have no locks; historic medication forms still match", () => {
  const data = fixture();
  delete data.timingRules;
  assert.equal(timingBadges(timingIndex(data)).size, 0);
  data.timingRules = [
    { id: "type", scope: "type", target: "drops", minutes: 1 },
  ];
  data.intakes = [{ ...intake("old", "unlinked", 0), medicationForm: "drops" }];
  assert.throws(
    () => checkIntakeTiming(data, { medicationId: "b", takenAt: instant(0.5) }),
    /requires/,
  );
  assert.doesNotThrow(() =>
    checkIntakeTiming(data, { medicationId: "c", takenAt: instant(0.5) }),
  );
});
test("rule creation and editing validate scope, duration and unique target in the journal", () => {
  const data = fixture();
  for (const payload of [
    { scope: "type", target: "unknown", minutes: 5 },
    { scope: "category", target: "unknown", minutes: 5 },
    { scope: "medication", target: "a", minutes: 0 },
    { scope: "type", target: "drops", minutes: 1.5 },
  ])
    assert.equal(timingRuleInput.safeParse(payload).success, false);
  const rule: TimingRule = {
    id: "new",
    scope: "type",
    target: "drops",
    minutes: 12,
  };
  saveTimingRule(data, rule, false);
  assert.throws(
    () => saveTimingRule(data, { ...rule, id: "copy" }, false),
    /already covers/,
  );
  saveTimingRule(data, { ...rule, minutes: 42 }, true);
  assert.equal(data.timingRules?.find((r) => r.id === "new")?.minutes, 42);
  assert.throws(
    () => saveTimingRule(data, { ...rule, id: "missing" }, true),
    /removed/,
  );
});
