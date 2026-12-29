import { test } from "node:test";
import assert from "node:assert/strict";
import { morningSleepDefaults, reviewSleepReport } from "./morning-sleep";
import { reviseSleepReading } from "./sleep-report-calculations";
import { sleepReviewCounts, sleepReviewOrigin } from "./sleep-review-fields";

test("the review counts readings once, including a recorded zero and optional personal fields", () => {
  const empty = morningSleepDefaults();
  const report = reviewSleepReport(empty, { lightMinutes: "0" });
  assert.equal(sleepReviewCounts(report).filled, 1);
  assert.equal(sleepReviewOrigin(report, "sleepHours"), "partial");
  assert.equal(sleepReviewCounts(report).derived, 2);
  const entered = reviseSleepReading(
    { ...report, outOfBed: "07:00" },
    "outOfBed",
  );
  assert.equal(
    sleepReviewCounts(entered).manual,
    sleepReviewCounts(report).manual - 1,
  );
  assert.equal(
    sleepReviewOrigin(
      reviseSleepReading({ ...entered, outOfBed: "" }, "outOfBed"),
      "outOfBed",
      true,
    ),
    "missing",
  );
  assert.equal(sleepReviewOrigin(empty, "outOfBed"), undefined);
  assert.equal(sleepReviewOrigin(empty, "sleepHours", true), "waiting");
});

test("report coverage uses all visible fields and keeps manual edits separate from extraction", () => {
  const opening = { ...morningSleepDefaults(), sleepQuality: 4 };
  const draft = reviewSleepReport(opening, { reportScore: "80" });
  const edited = reviseSleepReading({ ...draft, outOfBed: "08:00" }, "outOfBed");
  const counts = sleepReviewCounts(edited);
  assert.equal(counts.filled, 1);
  assert.equal(counts.entered, 1);
  assert.equal(counts.kept, 1);
  assert.equal(counts.waiting, 2);
  assert.equal(counts.total, counts.filled + counts.derived + counts.manual + counts.kept + counts.entered + counts.waiting);
  assert.equal(counts.readPercent, Math.round(100 / counts.total));
  assert.equal(counts.withInferencePercent, Math.round(100 * (1 + counts.derived) / counts.total));
});
