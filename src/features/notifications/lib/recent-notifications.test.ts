import assert from "node:assert/strict";
import test from "node:test";
import {
  bindRecent,
  clearRecent,
  recentSnapshot,
  recordRecent,
  refreshRecent,
} from "./recent-notifications";
import {
  historyDay,
  historyIntervals,
  intervalNotices,
  occupiedHistory,
} from "./notification-history-intervals";

test("receipts survive reload, retain legacy text, isolate journals and expire", (t) => {
  const now = Date.parse("2026-12-29T13:00Z");
  t.mock.timers.enable({ apis: ["Date"], now });
  const storage = Object.create({
    getItem(this: Record<string, string>, k: string) {
      return this[k] ?? null;
    },
    setItem(this: Record<string, string>, k: string, v: string) {
      this[k] = v;
    },
    removeItem(this: Record<string, string>, k: string) {
      delete this[k];
    },
  });
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
  try {
    const item = {
      key: "receipt",
      createdAt: now,
      heading: "Saved",
      message: "Entry saved.",
    };
    const legacy = { ...item, key: "legacy", createdAt: now - 3600000, heading: "5 mg daily max saved.", message: "Opiate · Nov 30 → Open-ended" };
    storage.setItem(
      "journal-recent:v1:A:legacy",
      JSON.stringify({ ...legacy, undo: { token: "fixture" } }),
    );
    bindRecent("A");
    recordRecent({ ...item, kind: "success" });
    recordRecent({ ...item, message: "Duplicate" });
    recordRecent({ ...item, key: "other-stock", kind: "warning" }, "B");
    assert.deepEqual(
      recentSnapshot("A").map((row) => row.key),
      ["receipt", "legacy"],
    );
    assert.equal("undo" in recentSnapshot("A")[1], false);
    assert.equal(recentSnapshot("A")[1].message, "Opioids · Nov 30 → Open-ended");
    assert.deepEqual(recentSnapshot("B"), []);
    bindRecent("B");
    recordRecent({ ...item, heading: "Other journal" });
    bindRecent("A");
    assert.equal(recentSnapshot("A")[0].heading, "Saved");
    clearRecent("B");
    assert.equal(recentSnapshot("A").length, 2);
    t.mock.timers.tick(26 * 3600000);
    refreshRecent();
    assert.deepEqual(recentSnapshot("A"), []);
    assert.deepEqual(Object.keys(storage), []);
  } finally {
    bindRecent(null);
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});

const zone = "Europe/Vienna";
test("cumulative windows share edges, retain incoming notices and stop at 06:00", () => {
  const anchor = Date.parse("2026-12-29T14:00:00+01:00");
  const day = historyDay(anchor, zone);
  const ranges = historyIntervals(anchor, day.start);
  const ago = (minutes: number) => anchor - minutes * 60000;
  assert.deepEqual(
    ranges.map((r) => r.start),
    [30, 60, 150, 300, 480].map(ago),
  );
  assert.deepEqual(
    ranges.map((r) => r.end),
    [0, 30, 60, 150, 300].map(ago),
  );
  const records = [
    { createdAt: day.reset },
    ...[-1, 0, 30, 30.01, 150, 480, 481].map((m) => ({ createdAt: ago(m) })),
  ];
  assert.deepEqual(
    intervalNotices(records, ranges, day.reset).map((g) =>
      g.map((r) => r.createdAt),
    ),
    [[-1, 0, 30], [30.01], [150], [], [480]].map((g) => g.map(ago)),
  );
  assert.deepEqual(historyIntervals(day.start, day.start), []);
});
test("local midnight and both clock changes respect the tracking day and 24-hour limit", () => {
  const ms = 3600000;
  for (const [stamp, day, hours] of [
    ["2026-03-29T05:59:00+02:00", "2026-03-28", 23],
    ["2026-10-25T05:59:00+01:00", "2026-10-24", 25],
    ["2026-12-29T00:00:00+01:00", "2026-12-28", 24],
  ] as const) {
    const anchor = Date.parse(stamp);
    const bounds = historyDay(anchor, zone);
    assert.equal(bounds.day, day);
    assert.equal((bounds.reset - bounds.start) / ms, hours);
    const ranges = historyIntervals(anchor, bounds.start);
    assert.equal(
      ranges.at(-1)?.start,
      Math.max(bounds.start, anchor - 24 * ms),
    );
    assert.equal(historyDay(bounds.reset, zone).start, bounds.reset);
  }
});

test("one press reveals the next occupied window across gaps; empty tails end immediately", () => {
  const groups = [[], [], ["first"], [], ["second"], [], []];
  assert.deepEqual(occupiedHistory(groups, 1), { visible: [], next: 2 });
  assert.deepEqual(occupiedHistory(groups, 3), { visible: [2], next: 4 });
  assert.deepEqual(occupiedHistory(groups, 5), {
    visible: [2, 4],
    next: undefined,
  });
  // An incoming notification appears above earlier windows already revealed.
  assert.deepEqual(occupiedHistory([["new"], ...groups.slice(1)], 5), {
    visible: [0, 2, 4],
    next: undefined,
  });
  assert.deepEqual(occupiedHistory([[], []], 1), {
    visible: [],
    next: undefined,
  });
});
