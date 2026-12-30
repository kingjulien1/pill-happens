export type BodyKind = "moon" | "sun";
export type OrbitBounds = { width: number; x: number; diameter: number };

export const ENTRY_SECONDS = 3.75;

/** Coordinates are relative to the resting centre. The moon rounds the far
 * apsis before returning along the near half of the same inclined ellipse. */
export function orbitPose(
  kind: BodyKind,
  t: number,
  { width, x, diameter }: OrbitBounds,
) {
  const r = diameter / 2;
  if (kind === "sun") {
    const approach = 1 - t;
    const arc = Math.PI * 1.65 * t;
    return {
      x: (width - x + r * 2.4) * approach - r * 0.34 * Math.sin(arc) * approach,
      y: -r * approach * (1.1 + 1.4 * Math.sin(arc)),
      scale: 1 - 0.86 * approach + 0.07 * Math.sin(Math.PI * t),
    };
  }
  const start = -r * 2.4;
  const radius = (width * 0.8 - start) / 2;
  const end =
    2 * Math.PI -
    Math.acos(Math.max(-1, Math.min(1, 1 - (x - start) / radius)));
  const angle = end * t;
  const depth = Math.sin(angle);
  return {
    x: start + radius * (1 - Math.cos(angle)) - x,
    y: r * 0.94 * (Math.sin(end) - depth),
    scale: 0.13 + 0.87 * t + 0.13 * Math.sin(Math.PI * t) * (1 - depth),
  };
}
