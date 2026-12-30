/** Coordinates are in the bottle stage's viewBox. Positive z points toward
 * the viewer. Every launch samples the moving rim at its own release time. */
const radians = Math.PI / 180;
const perspective = 600;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
function ease(t: number, start: number, end: number) {
  const x = clamp((t - start) / (end - start));
  return x * x * (3 - 2 * x);
}

export function bottlePose(time: number) {
  const t = clamp(time);
  const tip = ease(t, 0.1, 0.47);
  const contact = ease(t, 0.36, 0.48) - ease(t, 0.49, 0.64);
  const angle = 97 * tip + 7 * contact;
  const axis = angle * radians;
  const yaw = -0.22 + 0.29 * tip;
  const pitch = 0.19 + 0.13 * tip;
  const x = -46 + 18 * tip;
  // Pivot around the base, then the shoulder as the cylinder meets the table.
  const support = Math.max(
    81 * Math.cos(pitch) * Math.cos(axis) + 40 * Math.sin(axis),
    65 * Math.cos(pitch) * Math.cos(axis) + 51 * Math.sin(axis),
    -32 * Math.cos(pitch) * Math.cos(axis) + 50 * Math.sin(axis),
  );
  const y = 81 - support;
  const neck = -71 * Math.cos(pitch);
  return {
    x,
    y,
    angle,
    yaw,
    pitch,
    mouthX: x - neck * Math.sin(axis),
    mouthY: y + neck * Math.cos(axis),
  };
}

export const TABLETS = Array.from({ length: 34 }, (_, i) => {
  const seed = (n: number) =>
    (((Math.sin((i + 1) * n) * 4364.738) % 1) + 1) % 1;
  const release = 0.358 + i * 0.0094;
  const { mouthX, mouthY } = bottlePose(release);
  return {
    release,
    x: mouthX,
    y: mouthY,
    z: (seed(57) - 0.5) * 12,
    vx: 37 + seed(31) * 72,
    vy: 5 + seed(23) * 19,
    vz: (seed(47) - 0.52) * 145,
    floor: 79 + seed(19) * 21,
    spin: seed(11) * 5 + 3,
    phase: seed(13) * 6.28,
    radius: 5.7 + seed(17) * 2.5,
  };
});

export function tabletPose(i: number, time: number) {
  const pill = TABLETS[i];
  const age = (clamp(time) - pill.release) * 6.425;
  if (age < 0) return null;
  const gravity = 262;
  const impact =
    (Math.sqrt(pill.vy * pill.vy + 2 * gravity * (pill.floor - pill.y)) -
      pill.vy) /
    gravity;
  const flight = Math.min(impact, age);
  let y = pill.y + pill.vy * flight + 0.5 * gravity * flight * flight;
  const after = Math.max(0, age - impact);
  if (after > 0) {
    // Two diminishing rebounds, then rolling friction.
    let v = (pill.vy + gravity * impact) * 0.34;
    let rest = after;
    for (let bounce = 0; bounce < 2; bounce++) {
      const span = (2 * v) / gravity;
      if (rest <= span) {
        y = pill.floor - v * rest + (gravity * rest * rest) / 2;
        break;
      }
      rest -= span;
      y = pill.floor;
      v *= 0.39;
    }
  }
  const roll = (1 - Math.exp(-after * 1.35)) / 1.35;
  const travel = flight + roll;
  const z = pill.z + pill.vz * travel;
  const scale = perspective / (perspective - z);
  const turn = pill.phase + pill.spin * flight + (pill.vx * roll) / pill.radius;
  const settle = ease(after, 0.32, 1.37);
  return {
    x: (pill.x + pill.vx * travel) * scale,
    y: y * scale + z * 0.13,
    z,
    scale,
    face: Math.cos(turn) * (1 - settle) + 0.42 * settle,
    angle: turn / radians,
  };
}
