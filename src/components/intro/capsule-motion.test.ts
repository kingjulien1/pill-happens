import assert from "node:assert/strict";
import test from "node:test";
import { capsulePose } from "./capsule-motion";

test("the first-paint pose and final pose also bound early and late frames", () => {
  assert.deepEqual(capsulePose(-1), capsulePose(0));
  assert.deepEqual(capsulePose(2), capsulePose(1));
});

test("one smooth turn retains volume and the lip follows the projected circular seam", () => {
  let previous = -Infinity;
  for (let frame = 0; frame <= 60; frame++) {
    const pose = capsulePose(frame / 60);
    const angle = Number(pose.transform.match(/rotate\(([-.\d]+)\)/)?.[1]);
    assert.ok(angle >= -32 && angle <= 26 && angle > previous);
    const length = Number(pose.base.match(/V ([.\d]+)/)?.[1]);
    const depth = Number(pose.seam.match(/A 33 ([.\d]+)/)?.[1]);
    assert.ok(Math.abs((length / 44) ** 2 + (depth / 33) ** 2 - 1) < 1e-8);
    previous = angle;
  }
});
