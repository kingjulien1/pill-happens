import assert from "node:assert/strict";
import test from "node:test";
import { bottlePose, tabletPose, TABLETS } from "./bottle-motion";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";

test("the bottle tips from upright and stays on its side as the tablets roll", () => {
  assert.equal(bottlePose(0).angle, 0);
  assert.ok(bottlePose(TABLETS[0].release).angle > 60);
  assert.ok(bottlePose(1).angle > 90);
  assert.ok(TABLETS.length >= 30);
  const { release } = TABLETS[0];
  const landing = tabletPose(0, release + 0.13)!;
  const rolling = tabletPose(0, release + 0.29)!;
  assert.ok(rolling.angle > landing.angle && rolling.x > landing.x);
  assert.equal(INTRO_DURATION_MS, 10280 / 1.6);
});
test("each tablet starts at the current mouth and remains continuous at impact", () => {
  TABLETS.forEach((tablet, i) => {
    const mouth = bottlePose(tablet.release);
    assert.equal(tabletPose(i, tablet.release - 0.0001), null);
    const start = tabletPose(i, tablet.release)!;
    assert.ok(
      Math.abs(start.x - mouth.mouthX) < 1 &&
        Math.abs(start.y - mouth.mouthY) < 2,
    );
    let last = start;
    for (let t = tablet.release + 0.001; t <= 1; t += 0.001) {
      const p = tabletPose(i, t)!;
      assert.ok(
        Math.hypot(last.x - p.x, last.y - p.y) < 4 && Number.isFinite(p.angle),
      );
      last = p;
    }
  });
});
