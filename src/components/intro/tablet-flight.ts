import { introAnchor, type BodyKind } from "../layout/horizon-motion";

export const STORY_SECONDS = 5.1;
export const LIFTOFF = 2.46;
export const SPLASH = 4.18;
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
function ease(t: number) {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
}
function between(t: number, a: number, b: number) {
  return ease((t - a) / (b - a));
}
export function actingAt(t: number) {
  const blink = between(t, 1.67, 1.745) - between(t, 1.745, 1.86);
  return {
    eyes: between(t, 0.45, 0.91) * (1 - blink),
    glance: between(t, 0.94, 1.53),
    reach: between(t, 1.86, 2.27),
    tuck: between(t, 2.02, LIFTOFF) - between(t, LIFTOFF, 2.9),
    breath: Math.sin(t * 4.2),
  };
}
/** Position in viewport pixels. A quadratic fall carries the diver through
 * the aperture; the lower lip occludes the tablet before it disappears. */
export function diverAt(t: number, w: number, h: number) {
  const u = clamp((t - LIFTOFF) / (SPLASH - LIFTOFF)),
    a = actingAt(t);
  return {
    x: w * 0.5 + w * 0.472 * u ** 1.25,
    y:
      h * 0.5 +
      h * 0.452 * u * u -
      Math.sin(Math.PI * u) * Math.min(w * 0.24, h * 0.245, 148),
    rotation: -8 * a.tuck + 138 * between(t, LIFTOFF, 4.02),
    sx: 1 + a.tuck * 0.12 - 0.12 * u,
    sy: 1 - a.tuck * 0.2 + 0.085 * Math.sin(Math.PI * u),
    opacity: 1 - between(t, SPLASH - 0.12, SPLASH + 0.06),
  };
}
export function companionAt(kind: BodyKind, t: number, w: number, h: number) {
  const sun = kind === "sun",
    r = Math.min(w * 0.31, h * 0.235, 194),
    tilt = -0.235;
  const tau = Math.PI * 2;
  const angle = (sun ? 0.51 : 1.01) * tau + tau * 0.91 * between(t, 0.12, 3.98);
  const x = r * Math.cos(angle),
    y = r * 0.4 * Math.sin(angle);
  const settle = between(t, 2.98, STORY_SECONDS - 0.12),
    anchor = introAnchor(kind, w, h);
  const orbitX = w * 0.5 + x * Math.cos(tilt) - y * Math.sin(tilt),
    orbitY = h * 0.5 + x * Math.sin(tilt) + y * Math.cos(tilt);
  const scale =
    anchor.scale *
    (0.83 + 0.18 * Math.sin(angle)) *
    (0.4 + 0.6 * between(t, 0, 0.62));
  return {
    x: orbitX + (anchor.x - orbitX) * settle,
    y: orbitY + (anchor.y - orbitY) * settle,
    scale: scale + (anchor.scale - scale) * settle,
    front: Math.sin(angle) > 0,
    opacity: 0.75 * between(t, 0, 0.48),
  };
}
