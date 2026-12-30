import assert from "node:assert/strict";
import test from "node:test";
import { bottlePose, capPose, tabletPose, TABLETS } from "./bottle-motion";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";

test("the cap clears the rim before the first tablet leaves and seats again", () => {
  const gap = (t: number) => {
    const b = bottlePose(t),
      c = capPose(t);
    return Math.hypot(c.x - b.mouthX, c.y - b.mouthY);
  };
  assert.ok(gap(0) < 10 && gap(1) < 10 && gap(TABLETS[0].release) > 80);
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
