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
  const rise = ease(t, 0, 0.13);
  const tip = ease(t, 0.27, 0.49) - ease(t, 0.66, 0.86);
  const wind = ease(t, 0.13, 0.235) - ease(t, 0.235, 0.34);
  const shake =
    (ease(t, 0.4, 0.47) - ease(t, 0.64, 0.75)) * Math.sin((t - 0.43) * 47);
  const angle =
    -11 +
    12 * rise -
    16 * wind +
    108 * tip +
    10 * shake -
    7 * (ease(t, 0.78, 0.85) - ease(t, 0.85, 0.94));
  const yaw = -0.52 + 0.54 * rise - 0.26 * wind + 0.32 * tip + 0.12 * shake;
  const pitch = 0.19 + 0.08 * wind + 0.21 * tip;
  const x = -6 - 50 * tip;
  const y = 16 + 28 * (1 - rise) - 30 * tip;
  const axis = angle * radians;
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

export function capPose(time: number) {
  const t = clamp(time);
  const bottle = bottlePose(t);
  const screw = ease(t, 0.115, 0.29);
  const loose = screw - ease(t, 0.76, 0.9);
  const floating = ease(t, 0.22, 0.365) - ease(t, 0.725, 0.865);
  const axis = bottle.angle * radians;
  const along = (9 + 12 * loose) * Math.cos(bottle.pitch);
  // Separate in the neck's own axis before the cap travels on its overhead arc.
  const attachedX = bottle.mouthX + along * Math.sin(axis);
  const attachedY = bottle.mouthY - along * Math.cos(axis);
  return {
    x: attachedX + (-88 - attachedX) * floating,
    y: attachedY + (-129 - 7 * Math.sin((t - 0.3) * 9) - attachedY) * floating,
    angle:
      bottle.angle * (1 - floating) + (-23 + 13 * Math.sin(t * 12)) * floating,
    pitch: bottle.pitch + 0.34 * floating,
    spin: screw * 5.3 + ease(t, 0.29, 0.8) * 2.1 - ease(t, 0.8, 0.94) * 3.1,
  };
}

export const TABLETS = Array.from({ length: 28 }, (_, i) => {
  const seed = (n: number) =>
    (((Math.sin((i + 1) * n) * 4364.738) % 1) + 1) % 1;
  const release = 0.443 + i * 0.00775;
  const { mouthX, mouthY } = bottlePose(release);
  return {
    release,
    x: mouthX,
    y: mouthY,
    z: (seed(57) - 0.5) * 12,
    vx: 44 + seed(31) * 46,
    vy: -32 - seed(23) * 61,
    vz: (seed(47) - 0.48) * 114,
    floor: 99 + seed(19) * 22,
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
  let flight = Math.min(impact, age);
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
  flight += 0.58 * (1 - Math.exp(-after * 1.72));
  const z = pill.z + pill.vz * flight;
  const scale = perspective / (perspective - z);
  const turn =
    pill.phase +
    pill.spin * (Math.min(age, impact) + 0.52 * (1 - Math.exp(-after * 2)));
  const settle = ease(after, 0, 0.83);
  return {
    x: (pill.x + pill.vx * flight) * scale,
    y: y * scale + z * 0.13,
    z,
    scale,
    face: Math.cos(turn) * (1 - settle) + 0.42 * settle,
    angle:
      (turn * 31 + i * 11) * (1 - settle) + (((i * 29) % 40) - 20) * settle,
  };
}
