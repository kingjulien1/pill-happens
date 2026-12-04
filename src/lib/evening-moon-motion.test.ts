import assert from "node:assert/strict";
import test from "node:test";
import {
  eveningMoonMotion,
  getEveningStarDuration,
  getEveningStarSize,
} from "./evening-moon-motion";

test("the moon stays centered through its entrance and the full turn", () => {
  const { arrival, libration } = eveningMoonMotion;
  for (const frame of [...arrival.frames, ...libration.frames]) {
    assert.match(frame.transform, /^rotate\([-\d.]+deg\) scale\([\d.]+\)$/);
  }
  assert.equal(arrival.frames[0].opacity, 0);
  assert.equal(arrival.frames.at(-1)?.opacity, 1);
  assert.equal(arrival.frames.at(-1)?.transform, libration.frames[0].transform);
  assert.equal(
    libration.frames.at(-1)?.transform,
    libration.frames[0].transform,
  );
});

test("each random star scales its entire glyph and extends its lifespan proportionally", () => {
  for (const sample of [0, 0.25, 0.5, 0.75, 1]) {
    assert.ok(
      Math.abs(getEveningStarSize(sample) / (7 + sample * 2.4) - 1.436) < 1e-10,
    );
    assert.ok(
      Math.abs(
        getEveningStarDuration(sample) / (1250 + sample * 1450) - 4 / 3,
      ) < 1e-10,
    );
  }
});
