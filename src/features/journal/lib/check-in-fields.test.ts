import assert from "node:assert/strict";
import test from "node:test";
import { emptyData } from "@/lib/domain";
import { emptyMorningSleep } from "@/features/check-ins/sleep/lib/morning-sleep";
import type { DailyCheckIn } from "@/features/check-ins/lib/daily-check-in";
import { checkInFields } from "./check-in-fields";
import {
  searchJournalMentions,
  getJournalMentionToken,
  applyJournalMention,
  parseJournalMentionHref,
} from "./journal-mentions";

const day = "2026-12-29";
const record: DailyCheckIn = {
  day,
  note: "",
  createdAt: day + "T20:00:00Z",
  updatedAt: day + "T20:00:00Z",
  energy: 2,
  stress: null,
  moods: ["calm", "hopeful"],
  sleepHours: null,
  helped: "Walk\nCall home",
};
test("individual feelings and reminder references stay tied to their own day and answer", () => {
  const data = emptyData();
  data.dailyCheckIns = [
    record,
    { ...record, day: "2026-12-30", moods: ["happy"] },
  ];
  const find = (text: string) =>
    searchJournalMentions(data, text, "2026-12-30", "#", new Date(), day);
  const [mood] = find("evening calm");
  assert.equal(mood.label, "Calm");
  assert.deepEqual(parseJournalMentionHref(mood.href), {
    kind: "checkInField",
    day,
    period: "evening",
    field: "feeling-calm",
  });
  assert.equal(find("happy").length, 0);
  const token = getJournalMentionToken("#calm", 5)!;
  assert.ok(
    applyJournalMention("#calm", token, mood)?.value.includes(mood.href),
  );
  for (const value of [
    "# Heading",
    "##",
    "\u0060#calm",
    "#calm\nnext",
    "word#calm",
  ])
    assert.equal(getJournalMentionToken(value, value.length), null);
  const old = find("Call home")[0].href;
  data.dailyCheckIns = [{ ...record, helped: "Call home\nWalk" }];
  assert.equal(find("Call home")[0].href, old);
  assert.ok(!old.includes("home"));
  data.dailyCheckIns = [{ ...record, helped: "Walk" }];
  assert.equal(find("Call home").length, 0);
});
test("readings retain zero values, historical rating scales and the saved report provenance", () => {
  const fields = checkInFields({
    ...record,
    period: "morning",
    morningSleep: {
      ...emptyMorningSleep(),
      lightsOut: "23:00",
      gotUp: "07:00",
      totalSleepMinutes: 420,
      nightSounds: { coughingRate: 0 },
      importOrigins: { gotUp: "read" },
    },
  });
  assert.equal(fields.find((f) => f.key === "gotUp")?.origin, "read");
  assert.equal(fields.find((f) => f.key === "energy")?.value, "2 / 5");
  assert.equal(fields.find((f) => f.key === "sleepEfficiency")?.value, "88%");
  assert.match(fields.find((f) => f.key === "coughingRate")!.value, /^0/);
  assert.ok(!fields.some((f) => f.key === "stress"));
});
