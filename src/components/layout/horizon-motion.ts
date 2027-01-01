export type BodyKind = "moon" | "sun";
export type OrbitPose = { x: number; y: number; scale: number };
export type OrbitBounds = {
  width: number;
  x: number;
  diameter: number;
  start?: OrbitPose;
};

export const ENTRY_SECONDS = 3.75;
export const SUN_AFTERGLOW_SECONDS = 0.25;
// All three stages scale the same 72px artwork, including its corona and halo.
export const BODY_SIZE = 72;

/** Sample the same orbit a fraction of a second earlier. Working in the
 * globe's local pixels keeps the trailing corona attached even at intro scale. */
export const CORONA_LAG_SECONDS = 0.09;
export function paintCoronaWake(actor: HTMLElement, pose: OrbitPose, previous: OrbitPose) {
  const dx = (previous.x - pose.x) / Math.max(0.1, pose.scale);
  const dy = (previous.y - pose.y) / Math.max(0.1, pose.scale);
  const factor = Math.min(0.45, 8 / (Math.hypot(dx, dy) || 1));
  actor.style.setProperty("--wake-x", (dx * factor).toFixed(2) + "px");
  actor.style.setProperty("--wake-y", (dy * factor).toFixed(2) + "px");
}

export function introAnchor(
  kind: BodyKind,
  width: number,
  height: number,
): OrbitPose {
  const sun = kind === "sun";
  const diameter = Math.min(51, Math.max(29, width * 0.086)) * (sun ? 1 : 0.9);
  return {
    x: width * (sun ? 0.82 : 0.17),
    y: height * (sun ? 0.28 : 0.7),
    scale: diameter / BODY_SIZE,
  };
}

/** One inclined ellipse for both entries. A captured viewport pose replaces
 * the ordinary offstage start, including its depth (apparent diameter). */
export function orbitPose(
  kind: BodyKind,
  t: number,
  bounds: OrbitBounds,
): OrbitPose {
  const { width, x, diameter } = bounds,
    side = kind === "sun" ? 1 : -1;
  const start = bounds.start ?? {
    x: (side === 1 ? width + diameter : -diameter) - x,
    y: -diameter * 0.96,
    scale: (diameter / BODY_SIZE) * 0.14,
  };
  const angle = Math.PI * t;
  const mix = (1 - Math.cos(angle)) * 0.5;
  const swing = Math.sin(angle);
  const reach = width * (bounds.start ? 0.21 : 0.48);
  return {
    x: start.x * (1 - mix) - side * reach * swing * swing,
    y: start.y * (1 - mix) - swing * diameter * (1.15 + 0.62 * Math.cos(angle)),
    scale:
      start.scale * (1 - mix) +
      (diameter / BODY_SIZE) * (mix + 0.13 * swing * swing),
  };
}
