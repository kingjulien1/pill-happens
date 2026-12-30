import { gsap } from "gsap";
import type { RefObject } from "react";
import {
  ENTRY_SECONDS,
  orbitPose,
  type BodyKind,
  type OrbitBounds,
} from "./horizon-motion";

export type OrbitClock = {
  elapsed: number;
  turn: number;
  paint?: (elapsed: number, turn: number) => void;
};

/** One visible-time clock drives both the compositor orbit and the globe.
 * A slow-loading or lost GPU adopts exactly the pose already on screen. */
export function playOrbit(
  kind: BodyKind,
  actor: HTMLDivElement,
  bounds: RefObject<OrbitBounds>,
  clock: OrbitClock,
) {
  const values = { travel: 0, turn: 0 };
  const arcSeconds = kind === "moon" ? ENTRY_SECONDS : 1.65;
  const sequence = gsap
    .timeline({ paused: true })
    .addLabel("emerge", 0)
    .to(
      values,
      {
        travel: 1,
        duration: arcSeconds,
        ease: kind === "moon" ? "sine.inOut" : "power2.out",
      },
      "emerge",
    )
    .to(
      values,
      { turn: 1, duration: ENTRY_SECONDS, ease: "power2.out" },
      "emerge",
    );
  let previous = performance.now(),
    frame = 0,
    timer: ReturnType<typeof setTimeout>;
  function draw() {
    const now = performance.now();
    clock.elapsed += (now - previous) / 1000;
    previous = now;
    if (sequence.time() < ENTRY_SECONDS)
      sequence.time(Math.min(ENTRY_SECONDS, clock.elapsed));
    clock.turn = values.turn;
    if (clock.elapsed < arcSeconds) {
      const { x, y, scale } = orbitPose(kind, values.travel, bounds.current);
      actor.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${scale.toFixed(4)})`;
    } else if (actor.style.transform) actor.style.removeProperty("transform");
    const phase = clock.elapsed < ENTRY_SECONDS ? "entering" : "settled";
    if (actor.dataset.phase !== phase) actor.dataset.phase = phase;
    clock.paint?.(clock.elapsed, clock.turn);
    if (!actor.hasAttribute("data-rendered"))
      actor.style.setProperty(
        "--poster-turn",
        (10 * values.turn + clock.elapsed * 0.65).toFixed(2) + "deg",
      );
    if (clock.elapsed < arcSeconds) frame = requestAnimationFrame(draw);
    else
      timer = setTimeout(
        draw,
        1000 / (clock.elapsed < ENTRY_SECONDS ? 30 : 15),
      );
  }
  draw();
  return () => {
    sequence.kill();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
}
