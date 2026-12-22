import assert from "node:assert/strict";
import test from "node:test";
import { morningSleepDefaults, parseMorningSleepDraft } from "./morning-sleep";
import {
  reconstructSleepReport,
  reviseSleepReading,
} from "./sleep-report-calculations";
import { morningSleepSchema } from "@/lib/server/validation";

const example = {
  lightsOut: "23:50",
  gotUp: "12:05",
  awakeMinutes: "163",
  dreamMinutes: "70",
  lightMinutes: "412",
  deepMinutes: "90",
  fallAsleepMinutes: "26",
  snoringMinutes: "0",
};

test("recovers every single missing chart band or endpoint of the example night", () => {
  for (const key of [
    "lightsOut",
    "gotUp",
    "awakeMinutes",
    "dreamMinutes",
    "lightMinutes",
    "deepMinutes",
  ] as const) {
    const { [key]: expected, ...readings } = example;
    const draft = reconstructSleepReport(morningSleepDefaults(), readings);
    assert.equal(draft[key], expected, key);
    assert.equal(draft.importOrigins?.[key], "calculated");
    assert.equal(draft.fellAsleep, "00:16");
    assert.equal(draft.importOrigins?.snoringMinutes, "read");
  }
});

test("identifies missing observations, preserves kept values and recomputes after corrections", () => {
  const opening = { ...morningSleepDefaults(), regularity: "73" };
  const draft = reconstructSleepReport(opening, {
    lightsOut: "23:00",
    gotUp: "07:00",
    lightMinutes: "300",
    dreamMinutes: "60",
    awakeMinutes: "30",
  });
  assert.equal(draft.deepMinutes, "90");
  assert.equal(draft.importOrigins?.regularity, "kept");
  assert.equal(draft.importOrigins?.reportScore, "missing");
  assert.equal(draft.importOrigins?.outOfBed, "personal");
  const changed = reviseSleepReading({ ...draft, gotUp: "07:30" }, "gotUp");
  assert.equal(changed.deepMinutes, "120");
  const cleared = reviseSleepReading(
    { ...changed, awakeMinutes: "" },
    "awakeMinutes",
  );
  assert.equal(cleared.deepMinutes, "");
  assert.equal(cleared.awakeMinutes, "");
  assert.equal(cleared.importOrigins?.sleepMinutes, "partial");
  const repeated = reconstructSleepReport(changed, { awakeMinutes: "10" });
  assert.equal(repeated.deepMinutes, undefined);
  assert.equal(repeated.gotUp, "07:30");
  assert.equal(repeated.importOrigins?.gotUp, "kept");
});

test("two unknown stages stay blank while the full sleep total survives save and reopen", () => {
  const draft = reconstructSleepReport(morningSleepDefaults(), {
    lightsOut: "23:00",
    gotUp: "07:00",
    awakeMinutes: "40",
    lightMinutes: "300",
  });
  assert.equal(draft.sleepHours, "7");
  assert.equal(draft.sleepMinutes, "20");
  assert.equal(draft.deepMinutes, undefined);
  assert.equal(draft.dreamMinutes, undefined);
  const saved = morningSleepSchema.parse(parseMorningSleepDraft(draft).value);
  assert.equal(saved?.totalSleepMinutes, 440);
  assert.deepEqual(
    morningSleepDefaults(saved).importOrigins,
    draft.importOrigins,
  );
  assert.equal(morningSleepDefaults(saved).sleepMinutes, "20");
});

test("a zero residual is conclusive while equal clocks and conflicting latency cannot imply a stage", () => {
  const from = (values: Parameters<typeof reconstructSleepReport>[1]) =>
    reconstructSleepReport(morningSleepDefaults(), values);
  const zero = from({
    lightsOut: "01:00",
    gotUp: "05:00",
    lightMinutes: "240",
    awakeMinutes: "0",
  });
  assert.equal(zero.deepMinutes, "0");
  assert.equal(zero.dreamMinutes, "0");
  assert.equal(zero.fallAsleepMinutes, "0");
  assert.equal(
    from({
      lightsOut: "02:00",
      gotUp: "02:00",
      awakeMinutes: "0",
      lightMinutes: "1",
      deepMinutes: "0",
    }).dreamMinutes,
    undefined,
  );
  assert.equal(
    from({
      lightsOut: "01:00",
      gotUp: "05:00",
      awakeMinutes: "15",
      fallAsleepMinutes: "30",
      lightMinutes: "60",
      deepMinutes: "30",
    }).dreamMinutes,
    undefined,
  );
});
