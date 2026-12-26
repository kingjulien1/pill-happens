import assert from "node:assert/strict";
import test from "node:test";
import { Color, Object3D, Vector3 } from "three";
import { capsuleFrame, FOILS, flyFoil, poseFoil } from "./capsule-motion";

function sample(t: number, index: number) {
  const foil = new Object3D();
  const color = new Color();
  poseFoil(capsuleFrame(t), index, foil, color);
  foil.updateMatrix();
  return { foil, color };
}

test("the open knot fans out and the lead disc covers all viewport corners", () => {
  for (const aspect of [0.45, 1, 2.3]) {
    const cameraZ = 10.4 * Math.max(1.15, 1 / aspect);
    const lead = sample(1, 0).foil;
    flyFoil(lead, 0, 1, cameraZ, aspect, 29);
    const gap = cameraZ - lead.position.z;
    assert.ok(gap > 0.1);
    assert.ok(lead.position.x === 0 && Math.abs(lead.position.y) < 1e-8);
    assert.ok(lead.scale.x > gap * Math.tan(29 * Math.PI / 360) * Math.hypot(1, aspect));
    const directions = new Set<number>();
    for (let index = 8; index < FOILS; index++) {
      const foil = sample(1, index).foil;
      flyFoil(foil, index, 1, cameraZ, aspect, 29);
      directions.add(Math.floor(Math.atan2(foil.position.y, foil.position.x) * 3 / Math.PI));
    }
    assert.ok(directions.size >= 6);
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
