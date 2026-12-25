import { advanceLockTime, cardCountdown } from "./calculation/lock-time";
import { activeLockSchedule } from "./calculation/selection-locks";
import { carriedContributions, clearedHistory, untimedHistory, lockContribution } from "./calculation/readout-history";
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
  timingBadgeSchedule,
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
  const badges = timingBadges(index, start + 59 * 60_000);
  assert.equal(badges.get("a1")?.clears, start + 80 * 60_000);
  assert.deepEqual([...badges.keys()].sort(), ["a1", "b1"]);
  data.intakes = [intake("a2", "a", 120), ...data.intakes];
  const after = timingBadges(timingIndex(data), start + 181 * 60_000);
  assert.equal(after.size, 0);
});
test("the lock list shows every active saved rule and refreshes at starts, minute changes and expiry", () => {
  const data = fixture();
  // A fractional dose expires between clock minutes, before the next saved entry.
  data.intakes = [{ ...intake("a1", "a", 0), quantity: 0.125 }, intake("b1", "b", 50)];
  const index = timingIndex(data);
  const at = (minutes: number) => activeLockSchedule(index, start + minutes * 60_000);
  assert.deepEqual(at(-1), { active: [], nextChange: start });
  assert.deepEqual(at(0).active.map(w => w.rule.id), ["two", "three", "one"]);
  assert.equal(at(0).nextChange, start + 30_000);
  assert.deepEqual(at(2.5).active.map(w => w.rule.id), ["three", "one"]);
  assert.deepEqual(at(7.5), { active: [], nextChange: start + 50 * 60_000 });
  assert.deepEqual(at(50).active.map(w => w.rule.id), ["three"]);
  assert.deepEqual(at(80), { active: [], nextChange: Infinity });
});
test("the tooltip projects the selected rule from its own prior intake", () => {
  const index = timingIndex(fixture());
  const assess = (minutes: number, quantity: number) =>
    assessTiming(index.forMedication("a"), start + minutes * 60_000, quantity);
  const shared = assess(59, 0.1).preview;
  assert.equal(shared?.prior?.entry.id, "b1");
  assert.equal(shared?.clears, start + 83 * 60_000);
  const backfill = assess(35, 1).preview;
  assert.equal(backfill?.rule.id, "three");
  assert.equal(backfill?.prior?.entry.id, "a1");
  assert.equal(backfill?.next?.entry.id, "b1");
  assert.equal(backfill?.clears, start + 65 * 60_000);
  assert.equal(assess(80, 1).preview, undefined);
});
test("the draft timeline projects the longest capped lock even without a conflict", () => {
  const index = timingIndex(fixture());
  const first = assessTiming(index.forMedication("a"), start - 100 * 60_000, 0.5);
  assert.equal(first.blocked, false);
  assert.equal(first.projection?.clears, start - 70 * 60_000);
  const at = start + 10 * 60_000;
  const draft = assessTiming(index.forMedication("a"), at, 1).projection!;
  assert.equal(draft.rule.minutes, 60);
  assert.equal(draft.clears - at, 60 * 60_000);
  assert.equal(draft.clears - draft.prior!.clears, 10 * 60_000);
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
  assert.equal(timingBadges(timingIndex(data), start).size, 0);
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

test("one save can acknowledge overlapping intervals, but a new entry or changed rule needs a fresh review", () => {
  const data = fixture();
  const record = (minutes: number) => ({
    medicationId: "a",
    takenAt: instant(minutes),
  });
  const pending = assessTiming(
    timingIndex(data).forMedication("a"),
    start + 10 * 60000,
  ).conflicts;
  assert.ok(pending.length > 1);
  assert.throws(
    () => checkIntakeTiming(data, record(10), undefined, pending.slice(1)),
    /requires/,
  );
  assert.doesNotThrow(() =>
    checkIntakeTiming(data, record(10), undefined, pending),
  );
  // Live time can advance and a shorter interval can expire before saving.
  data.intakes = [intake("a1", "a", 0)];
  const withOneAnchor = assessTiming(
    timingIndex(data).forMedication("a"),
    start + 10 * 60000,
  ).conflicts;
  assert.doesNotThrow(() =>
    checkIntakeTiming(data, record(21), undefined, withOneAnchor),
  );
  data.timingRules![0] = { ...data.timingRules![0], minutes: 61 };
  assert.throws(
    () => checkIntakeTiming(data, record(10), undefined, withOneAnchor),
    /requires/,
  );
  data.timingRules![0].minutes = 60;
  data.intakes.push(intake("new", "a", 10));
  assert.throws(
    () => checkIntakeTiming(data, record(10), undefined, withOneAnchor),
    /requires/,
  );
});

test("an edit can unlock a backfill for one save without storing the override or changing a rule", () => {
  const data = fixture();
  data.intakes = [intake("earlier", "a", 0), intake("edited", "a", 180)];
  const entry = data.intakes[1];
  const revised = { ...entry, takenAt: instant(-5) };
  const replacement = { id: "replacement", createdAt: instant(200) };
  const review = assessTiming(
    timingIndex(data, entry.id).forMedication("a"),
    Date.parse(revised.takenAt),
  );
  assert.ok(review.next);
  assert.throws(
    () => intakeEditMutation(entry.id, revised, replacement).mutate(data),
    /requires/,
  );
  intakeEditMutation(entry.id, revised, replacement, review.conflicts).mutate(
    data,
  );
  assert.equal(entry.takenAt, revised.takenAt);
  assert.equal(Object.hasOwn(entry, "timingOverride"), false);
  assert.throws(
    () => checkIntakeTiming(data, { medicationId: "a", takenAt: instant(1) }),
    /requires/,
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

test("fractional quantities carry only unelapsed time, with independent capped and uncapped deadlines", () => {
  const update = (
    prior: ReturnType<typeof advanceLockTime> | undefined,
    t: number,
    q: number,
  ) => advanceLockTime(prior, t * 60_000, 60, q);
  let balance = update(undefined, 0, 0.5);
  for (const [t, quantity, limited, uncapped] of [
    [10, 1, 70, 90],
    [10, 2, 70, 210],
    [80, 0.25, 95, 225],
    [250, 0.25, 265, 265],
  ]) {
    balance = update(balance, t, quantity);
    assert.equal(balance.clears, limited * 60_000);
    assert.equal(balance.uncappedClears, uncapped * 60_000);
  }
});
test("shared category countdowns reach eligible cards and recede at the window boundary", () => {
  const data = fixture();
  data.timingRules = [data.timingRules![2]];
  data.intakes = [
    intake("a1", "a", 0),
    { ...intake("b1", "b", 10), quantity: 0.25 },
    intake("c1", "c", 10),
  ];
  const index = timingIndex(data);
  const at = (m: number) => timingBadges(index, start + m * 60_000);
  assert.deepEqual([...at(5).keys()], ["a1"]);
  assert.equal(at(12).get("a1")?.clears, start + 37.5 * 60_000);
  assert.deepEqual([...at(27.5).keys()].sort(), ["a1", "b1"]);
  assert.deepEqual([...at(28).keys()], ["b1"]);
  assert.equal(at(37.499).size, 1);
  assert.equal(at(37.5).size, 0);
  const backfill = { medicationId: "a", takenAt: instant(-10) };
  assert.doesNotThrow(() =>
    checkIntakeTiming(data, { ...backfill, quantity: 0.25 }),
  );
  assert.throws(
    () => checkIntakeTiming(data, { ...backfill, quantity: 0.5 }),
    /requires/,
  );
});
test("card clocks use hours and minutes, minutes and seconds, or seconds alone", () => {
  for (const [ms, label] of [
    [3600000, "01:00"],
    [7200000 + 61234, "02:01"],
    [3599000, "59:59"],
    [60000, "01:00"],
    [599, "01"],
    [0, "00"],
  ] as const)
    assert.equal(cardCountdown(ms), label);
});

test("timeline wakes at future intakes, inclusive membership edges and expiry", () => {
  const data = fixture();
  data.timingRules = [data.timingRules![0]];
  data.intakes = [intake("first", "a", 0), intake("second", "a", 10)];
  const index = timingIndex(data);
  const at = (ms: number) => timingBadgeSchedule(index, ms);
  const second = start + 10 * 60_000;
  const edge = start + 60 * 60_000;
  const expiry = second + 60 * 60_000;
  assert.equal(at(start - 1).nextChange, start);
  assert.equal(at(start).nextChange, second);
  assert.equal(at(second).nextChange, edge + 1);
  assert.equal(at(edge).badges.has("first"), true);
  assert.equal(at(edge + 1).badges.has("first"), false);
  assert.equal(at(edge + 1).nextChange, expiry);
  assert.equal(at(expiry).nextChange, Infinity);
  assert.equal(at(expiry).badges.size, 0);
});

test("timing history stays hidden during a lock and shows three recent cleared entries after expiry", () => {
  const data = fixture();
  data.intakes = [0, 1, 2, 3, 4, 200].map(m => intake(String(m), "a", m));
  const history = timingIndex(data, "2").forMedication("a")[0].entries;
  const ids = (minute: number) => clearedHistory(history, start + minute * 60_000, history.some(row => row.at <= start + minute * 60_000 && row.clears > start + minute * 60_000)).map(row => row.entry.id);
  assert.deepEqual(ids(4), []);
  assert.deepEqual(ids(63), []);
  assert.deepEqual(ids(100), ["4","3","1"]);
  assert.deepEqual(ids(-1), []);
  const untimed = clearedHistory(untimedHistory(data.intakes, "a", "4"), start + 5 * 60_000, false);
  assert.deepEqual(untimed.map(row => row.entry.id), ["3","2","1"]);
  assert.ok(untimed.every(row => row.clears === undefined));
  assert.deepEqual(lockContribution(history[1].at, history[1].clears, history[0].clears), { carried: 59 * 60_000, added: 60_000 });
});

test("carried slices sum to the projected balance across ties, caps, backfills and edits", () => {
  const data = fixture();
  data.intakes = [
    { ...intake("a1", "a", 0), quantity: 0.5 },
    intake("a2", "a", 10),
    intake("a3", "a", 10),
    intake("a4", "a", 80),
  ];
  for (const exclude of [undefined, "a2"]) {
    const series = timingIndex(data, exclude).series.get("medication:a")!;
    for (const minute of [-1, 0, 10, 15, 30, 70, 80, 140]) {
      const at = start + minute * 60_000;
      const preview = assessTiming([series], at).projection!;
      const parts = carriedContributions(series.entries, at);
      assert.equal(parts.reduce((sum, part) => sum + part.remaining, 0),
        lockContribution(at, preview.clears, preview.prior?.clears).carried);
      assert.ok(parts.every(({ window, remaining }) => window.at <= at && window.entry.id !== exclude && remaining > 0));
      if (minute === 15 && !exclude) assert.deepEqual(parts.map(({ window, remaining }) =>
        [window.entry.id, remaining / 60_000]), [["a1", 15], ["a2", 40]]);
    }
  }
});
