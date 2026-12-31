import assert from "node:assert/strict";
import test from "node:test";
import { emptyData } from "@/lib/domain";
import { emptyMorningSleep } from "@/features/check-ins/sleep/lib/morning-sleep";
import { saveCheckInDetail, detailEdit } from "./journal-check-in-detail";

test("detail saves preserve other check-in answers and protect newer edits", () => {
  const state = emptyData(),
    day = "2026-12-29",
    now = new Date("2026-12-30T12:00Z");
  const metadata = {
    day,
    createdAt: day + "T08:00:00Z",
    updatedAt: day + "T18:00:00Z",
    sleepHours: null,
    stress: null,
    energy: null,
    helped: "",
    note: "Independent writing.",
  };
  state.dailyCheckIns = [
    {
      ...metadata,
      period: "morning",
      moods: [],
      morningSleep: {
        ...emptyMorningSleep(),
        restfulness: 3,
        gotUp: "07:40",
        importOrigins: { restfulness: "read" },
      },
    },
    { ...metadata, period: "evening", moods: ["hopeful"], helped: "Walk" },
  ];
  const edit = { day, period: "morning" as const, previous: 3, value: 4 };
  saveCheckInDetail(state, edit, now);
  const morning = state.dailyCheckIns[0],
    evening = state.dailyCheckIns[1];
  assert.equal(morning.note, metadata.note);
  assert.equal(morning.morningSleep?.gotUp, "07:40");
  assert.equal(morning.morningSleep?.importOrigins?.restfulness, "entered");
  saveCheckInDetail(state, edit, now);
  assert.equal(state.dailyCheckIns[0], morning);
  assert.throws(
    () => saveCheckInDetail(state, { ...edit, value: 7 }, now),
    /changed elsewhere/,
  );
  saveCheckInDetail(
    state,
    { day, period: "evening", previous: "Walk", value: "Walk\nCall" },
    now,
  );
  assert.deepEqual(state.dailyCheckIns[1].moods, evening.moods);
  assert.equal(state.dailyCheckIns[1].helped, "Walk\nCall");
  assert.ok(!detailEdit.safeParse({ ...edit, moods: ["calm"] }).success);
  assert.throws(
    () => saveCheckInDetail(state, { ...edit, day: "2026-12-31" }, now),
    /unavailable/,
  );
});
