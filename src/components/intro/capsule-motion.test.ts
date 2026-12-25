import assert from "node:assert/strict";
import test from "node:test";
import { Color, Object3D, Vector3 } from "three";
import { capsuleFrame, FOILS, poseFoil } from "./capsule-motion";

function sample(t: number, index: number) {
  const foil = new Object3D();
  const color = new Color();
  poseFoil(capsuleFrame(t), index, foil, color);
  foil.updateMatrix();
  return { foil, color };
}

test("every disc regains its original local pose, dimensions and enamel", () => {
  for (let i = 0; i < FOILS; i++) {
    const start = sample(0, i);
    const end = sample(1, i);
    assert.ok(start.color.equals(end.color));
    start.foil.matrix.elements.forEach((v, k) =>
      assert.ok(Math.abs(v - end.foil.matrix.elements[k]) < 1e-10),
    );
    assert.ok(
      Math.abs(sample(0.5, i).foil.scale.y - start.foil.scale.y) > 0.001,
    );
  }
});

test("discs advance continuously around the open knot and bank along its tangent", () => {
  for (let step = 35; step <= 68; step++) {
    const t = step / 100;
    for (let i = 0; i < FOILS; i++) {
      const current = sample(t, i).foil;
      const next = sample(t + 0.002, i).foil;
      assert.ok(current.position.distanceTo(next.position) > 0.009);
      const tangent = sample(t, (i + 1) % FOILS)
        .foil.position.sub(sample(t, (i + FOILS - 1) % FOILS).foil.position)
        .normalize();
      assert.ok(
        new Vector3(0, 1, 0).applyQuaternion(current.quaternion).dot(tangent) >
          0.998,
      );
    }
  }
});

test("the companion rings enter after the opening and leave ahead of the closing stack", () => {
  for (const t of [0, 0.24, 0.27, 0.76, 0.91, 1])
    assert.equal(capsuleFrame(t).companions, 0);
  assert.ok(capsuleFrame(0.31).companions < capsuleFrame(0.35).companions);
  assert.equal(capsuleFrame(0.5).companions, 1);
  assert.ok(capsuleFrame(0.7).companions > capsuleFrame(0.73).companions);
});
