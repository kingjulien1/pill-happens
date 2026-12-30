/** Orthographic projection of a two-piece capsule. Its round ends retain their
 * radius as it tilts. The projected barrel shortens by cos(pitch), while the
 * circular lip opens into an ellipse with minor radius r × sin(pitch). */
export function capsulePose(progress: number) {
  const t = Math.max(0, Math.min(1, progress));
  const eased = t * t * (3 - 2 * t);
  const pitch = ((37 - 29 * eased) * Math.PI) / 180;
  const halfBarrel = 44 * Math.cos(pitch);
  const lip = 33 * Math.sin(pitch);
  const float = Math.sin(Math.PI * eased);
  return {
    transform: `translate(${120 - 4 + 8 * eased} ${115 - 8 * float}) rotate(${-32 + 58 * eased})`,
    base: `M -32 -1 H 32 V ${halfBarrel} a 32 32 0 0 1 -64 0 Z`,
    cap: `M -33 0 V ${-halfBarrel} a 33 33 0 0 1 66 0 V 0 A 33 ${lip} 0 0 1 -33 0 Z`,
    seam: `M -33 0 A 33 ${lip} 0 0 0 33 0`,
    light: `translate(${-3 + 6 * eased} 0)`,
    shadow: `translate(120 207) scale(${1 - 0.16 * float} 1)`,
  };
}
