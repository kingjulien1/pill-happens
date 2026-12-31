import test from "node:test";
import assert from "node:assert/strict";
import {
  actingAt,
  companionAt,
  diverAt,
  LIFTOFF,
  SPLASH,
  STORY_SECONDS,
} from "./tablet-flight";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";
import {
  BODY_SIZE,
  ENTRY_SECONDS,
  SUN_AFTERGLOW_SECONDS,
  introAnchor,
  orbitPose,
} from "../layout/horizon-motion";

test("the tablet wakes in the viewport centre and reaches the lip on the impact beat", () => {
  assert.equal(INTRO_DURATION_MS, STORY_SECONDS * 1000);
  assert.equal(actingAt(0).eyes, 0);
  assert.equal(actingAt(1).eyes, 1);
  for (const [w, h] of [
    [320, 568],
    [428, 926],
    [1152, 760],
  ]) {
    assert.equal(diverAt(0, w, h).x, w / 2);
    assert.equal(diverAt(LIFTOFF, w, h).y, h / 2);
    assert.ok(diverAt(LIFTOFF + 0.24, w, h).y < h / 2);
    assert.ok(Math.abs(diverAt(SPLASH, w, h).x - w * 0.972) < 0.01);
    assert.equal(diverAt(STORY_SECONDS, w, h).opacity, 0);
  }
});
test("both projected bodies join Today at the same centre and apparent diameter, including a scrolled long day", () => {
  for (const [w, h] of [
    [320, 568],
    [428, 926],
    [1152, 760],
  ])
    for (const kind of ["sun", "moon"] as const) {
      const end = companionAt(kind, STORY_SECONDS, w, h),
        anchor = introAnchor(kind, w, h);
      assert.equal(end.opacity, 1);
      for (const y of [125, 800, 4000]) {
        const x = kind === "moon" ? 100 : w - 84;
        const bounds = {
          width: w,
          diameter: 62,
          x,
          start: { x: anchor.x - x, y: anchor.y - y, scale: anchor.scale },
        };
        const first = orbitPose(kind, 0, bounds),
          last = orbitPose(kind, 1, bounds);
        assert.ok(
          Math.abs(first.x + x - end.x) < 0.001 &&
            Math.abs(first.y + y - end.y) < 0.001,
        );
        assert.equal(first.scale, end.scale);
        assert.ok(Math.abs(last.x) + Math.abs(last.y) < 0.001);
        assert.equal(last.scale, 62 / BODY_SIZE);
      }
    }
  assert.equal(ENTRY_SECONDS + SUN_AFTERGLOW_SECONDS, 4);
});
