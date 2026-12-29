import assert from "node:assert/strict";
import test from "node:test";
import { newEvent, type JournalEvent } from "@/features/events/event";
import { eventOption, rankedOptions } from "@/features/events/event-catalog";
import { eventTrackingDay, groupMoments, notebookMoments } from "./notebook";
import {
  parseJournalMentionHref,
  searchJournalMentions,
} from "./journal-mentions";
import type { AppData } from "@/lib/domain";

const record = (
  id: string,
  day: string,
  time: string,
  optionId?: string,
): JournalEvent => ({
  ...newEvent(day + "T12:00", "direct"),
  id,
  day,
  time,
  optionId,
  createdAt: day + "T12:00:00Z",
  updatedAt: day + "T12:00:00Z",
});
test("overnight records stay in the previous tracking week and month, while an undated time stays on the recorded day", () => {
  const early = record("early", "2024-04-01", "05:59"),
    boundary = record("boundary", "2024-04-01", "06:00"),
    unknown = record("unknown", "2024-04-01", "");
  assert.equal(eventTrackingDay(early), "2024-03-31");
  const moments = notebookMoments(
    [],
    [unknown, early, boundary],
    "Europe/Vienna",
  );
  assert.deepEqual(
    moments.map((item) => item.key),
    ["event-boundary", "event-unknown", "event-early"],
  );
  assert.deepEqual(
    groupMoments(moments, "month").map(([key]) => key),
    ["2024-04-01", "2024-03-01"],
  );
  assert.deepEqual(
    groupMoments(moments, "week").map(([key]) => key),
    ["2024-04-01", "2024-03-25"],
  );
});
test("legacy and new options share usage history; recency breaks ties", () => {
  const legacy = {
    ...record("one", "2026-09-01", "13:00"),
    kind: "Panic attack" as const,
  };
  const items = [
    legacy,
    record("two", "2026-09-02", "10:00", "panic"),
    record("three", "2026-09-03", "11:00", "walk"),
    record("four", "2026-09-03", "10:00", "run"),
  ];
  assert.equal(eventOption(legacy).id, "panic");
  assert.deepEqual(
    rankedOptions(items)
      .slice(0, 3)
      .map((item) => item.id),
    ["panic", "walk", "run"],
  );
});
test("slash references resolve by event ID and only search the supplied journal snapshot", () => {
  const event = {
    ...record("id-a", "2026-09-02", "12:00", "walk"),
    title: "Lunch break stroll",
  };
  const snapshot = {
    events: [event],
    dailyCheckIns: [],
    settings: { timezone: "Europe/Vienna" },
    medications: [],
    intakes: [],
    goals: [],
  } as unknown as AppData;
  const href = searchJournalMentions(
    snapshot,
    "stroll",
    "2026-09-03",
    "/",
  ).find((m) => m.kind === "event")?.href;
  assert.equal(href, "/journal?event=id-a");
  assert.deepEqual(parseJournalMentionHref(href!), {
    kind: "event",
    id: "id-a",
  });
  assert.equal(parseJournalMentionHref("/journal?event=bad%2Fpath"), null);
  assert.ok(
    !searchJournalMentions(
      { ...snapshot, events: [] },
      "stroll",
      "2026-09-03",
      "/",
    ).some((m) => m.kind === "event"),
  );
});
