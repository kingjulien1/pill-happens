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
