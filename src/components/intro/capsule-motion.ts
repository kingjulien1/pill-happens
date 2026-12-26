import { Color, Euler, MathUtils, Quaternion, type Object3D } from "three";

export const FOILS = 72;
export const COMPANIONS = 7;

const turn = Math.PI * 2;
const { lerp, smootherstep } = MathUtils;
// Adjacent dyes share a hue, including the warm-to-cool turn at the waist.
const enamelStops = [
  "#ff9726", "#ff4a53", "#fd217e", "#eb27c8", "#ae36ff",
  "#7445ff", "#416aff", "#129fff", "#0dd5ed", "#30efd0",
].map((hex) => new Color(hex));

export function capsuleFrame(t: number) {
  const phase = turn * t;
  return {
    t,
    // Strictly increasing: every foil keeps travelling even at maximum opening.
    travel: phase - 0.72 * Math.sin(phase),
    twist: 0.82 * phase + 0.54 * Math.sin(phase),
    tube: 0.49 + 0.16 * Math.cos(2 * phase),
    lift: 0.72 + 0.19 * Math.sin(phase - 0.7),
    companions: smootherstep(t, 0.27, 0.37) * (1 - smootherstep(t, 0.67, 0.76)),
  };
}

/** A (2,3) torus knot. The derivative in cylindrical coordinates gives each
 * foil its bank and pitch through the over/under crossings. */
export function poseFoil(
  frame: ReturnType<typeof capsuleFrame>,
  index: number,
  pose: Object3D,
  color: Color,
) {
  const companion = index >= FOILS;
  const u = companion
    ? (index - FOILS + 0.28) / COMPANIONS
    : (index + 0.5) / FOILS;
  const offset = (u - 0.5) * turn;
  const delay = 0.048 * Math.abs(2 * u - 1);
  const unfold = companion
    ? 1
    : smootherstep(frame.t, delay, 0.28 + delay);
  const theta = offset + frame.travel + (companion ? 0.31 : 0);
  const azimuth = 2 * theta;
  const lobe = 3 * theta + frame.twist;
  const radius = 1.32 + (companion ? 0.46 : 0) + frame.tube * Math.cos(lobe);
  const z = frame.lift * Math.sin(lobe);
  const radialSpeed = -3 * frame.tube * Math.sin(lobe);
  const angularSpeed = 2 * radius;
  const pitch = Math.atan2(
    3 * frame.lift * Math.cos(lobe),
    Math.hypot(radialSpeed, angularSpeed),
  );
  const bank = Math.atan2(radialSpeed, angularSpeed);

  const stackY = (u - 0.5) * 3.65;
  const cap = Math.max(0, Math.abs(stackY) - 0.99) / 0.835;
  const stackWidth = 0.835 * Math.sqrt(1 - cap * cap);
  pose.position.set(
    unfold * radius * Math.cos(azimuth),
    lerp(stackY, radius * Math.sin(azimuth), unfold),
    unfold * z,
  );
  // The carrier completes two whole rotations. Its unwrapped angle avoids
  // a half-turn flip when the rack opens or closes across the angular seam.
  pose.rotation.set(
    pitch * unfold,
    (theta + 0.7 * Math.sin(lobe)) * unfold,
    2 * frame.travel + (2 * offset + (companion ? 0.62 : 0) - bank) * unfold,
    "ZXY",
  );
  const wave = 0.5 + 0.5 * Math.sin(lobe - frame.travel);
  const width = lerp(stackWidth, 0.29 + 0.16 * wave, unfold);
  pose.scale.set(
    width,
    lerp(0.024, 0.026 + 0.035 * wave, unfold),
    width * (1 - unfold * (0.36 - 0.21 * wave)),
  );
  if (companion)
    pose.scale.set(0.105, 0.039, 0.089).multiplyScalar(frame.companions);

  // The cosine traverses the dyes in both directions around the closed loop.
  const dye = lerp(u, 0.5 - 0.5 * Math.cos(theta - 0.55 * frame.twist), unfold);
  const position = dye * (enamelStops.length - 1);
  const stop = Math.min(Math.floor(position), enamelStops.length - 2);
  color.copy(enamelStops[stop]).lerp(enamelStops[stop + 1], smootherstep(position - stop, 0, 1));
}

const faceCamera = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0));
const frontCount = 8;

/** Eight adjacent foils peel toward the lens. Seven other ribbons leave on
 * radial bearings. Distances are in camera space so the wipe covers tablets
 * and narrow phones at the same moment. */
export function flyFoil(pose: Object3D, index: number, flight: number, cameraZ: number, aspect: number, verticalFov: number) {
  const p = smootherstep(flight, 0, 1);
  if (!p) return;
  if (index >= frontCount) {
    const ribbon = Math.floor((index - frontCount) / 10);
    const bearing = turn * (ribbon / 7 + 0.14) + 0.065 * (index % 10) + 0.48 * p;
    const spread = p * cameraZ * (0.75 + 0.06 * (index % 10));
    pose.position.x += spread * Math.cos(bearing);
    pose.position.y += spread * Math.sin(bearing);
    pose.position.z -= spread * 0.14;
    pose.rotation.z += 2.4 * p;
    return;
  }
  const lane = index / frontCount;
  const approach = smootherstep(flight, 0.03 * lane, 0.91 + 0.08 * lane);
  const gap = 0.5 + lane * 3;
  const arc = Math.sin(Math.PI * approach) * (0.8 + lane);
  pose.position.x = lerp(pose.position.x, lane * 2.8, approach) + arc * Math.sin(lane * turn);
  pose.position.y = lerp(pose.position.y, lane * 1.6, approach) + arc * Math.cos(lane * turn);
  pose.position.z = lerp(pose.position.z, cameraZ - gap, approach);
  pose.quaternion.slerp(faceCamera, approach);
  const coverRadius = gap * Math.tan(MathUtils.degToRad(verticalFov) / 2) * Math.hypot(aspect, 1) * 1.18;
  pose.scale.x = lerp(pose.scale.x, index === 0 ? coverRadius : 0.52, approach);
  pose.scale.z = lerp(pose.scale.z, pose.scale.x, approach);
}
