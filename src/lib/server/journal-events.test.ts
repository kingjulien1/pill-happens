import { test } from "node:test";
import assert from "node:assert/strict";
import { applyEventCommand, eventCommand } from "./journal-events";
import { newEvent, chronological } from "@/features/events/event";
import type { AppData } from "@/lib/domain";

const now = new Date("2026-03-10T23:10:00Z");
const id = "757f3b26-b64f-47ac-89d4-feb77ae86b34";
const fields = {
  ...newEvent("", "notes"),
  day: "2025-12-01",
  note: "First line\n\nLast line",
};
const create = { action: "create" as const, id, fields };
const fresh = (): AppData => ({
  medications: [],
  intakes: [],
  goals: [],
  settings: { timezone: "Europe/Vienna" },
});

test("a backdated note preserves its date, text, and unknown values across retries", () => {
  const state = fresh();
  applyEventCommand(state, eventCommand.parse(create), now);
  applyEventCommand(state, eventCommand.parse(create), now);
  assert.equal(state.events?.length, 1);
  assert.deepEqual(state.events?.[0], {
    ...fields,
    id,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });
});
test("rejects impossible dates, ratings and an ongoing event with a final duration", () => {
  for (const edit of [
    { intensity: 0 },
    { intensity: 11 },
    { disruption: 11 },
    { supportLevel: 0 },
    { day: "2025-02-29" },
    { time: "23:85" },
    { durationMinutes: -1 },
    { ongoing: true, durationMinutes: 5 },
  ])
    assert.equal(
      eventCommand.safeParse({ ...create, fields: { ...fields, ...edit } })
        .success,
      false,
    );
});
test("future validation follows journal time across midnight", () => {
  const state = fresh();
  const local = { ...fields, day: "2026-03-11", time: "00:10" };
  applyEventCommand(
    state,
    eventCommand.parse({ ...create, fields: local }),
    now,
  );
  assert.throws(
    () =>
      applyEventCommand(
        state,
        eventCommand.parse({ ...create, fields: { ...local, time: "00:11" } }),
        now,
      ),
    /past or present/,
  );
});
test("edits and deletions respect the revision that the person opened", () => {
  const state = fresh();
  const revision = now.toISOString();
  applyEventCommand(state, eventCommand.parse(create), now);
  const updated = { ...fields, intensity: 7 };
  applyEventCommand(
    state,
    eventCommand.parse({ action: "update", id, revision, fields: updated }),
    now,
  );
  assert.equal(state.events?.[0].intensity, 7);
  assert.throws(
    () => applyEventCommand(state, { action: "delete", id, revision }, now),
    /another device/,
  );
  const entry = state.events![0];
  assert.ok(chronological({ ...entry, day: "2026-01-01" }, entry) < 0);
  applyEventCommand(
    state,
    { action: "delete", id, revision: entry.updatedAt },
    now,
  );
  assert.deepEqual(state.events, []);
});
