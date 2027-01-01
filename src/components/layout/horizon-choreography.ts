import { gsap } from "gsap";
import type { RefObject } from "react";
import {
  BODY_SIZE,
  CORONA_LAG_SECONDS,
  ENTRY_SECONDS,
  SUN_AFTERGLOW_SECONDS,
  orbitPose,
  paintCoronaWake,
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
  onArrival: () => void,
) {
  const values = { travel: 0, turn: 0 };
  const arcSeconds = ENTRY_SECONDS;
  const end = arcSeconds + (kind === "sun" ? SUN_AFTERGLOW_SECONDS : 0);
  let arrived = clock.elapsed >= end;
  const sequence = gsap
    .timeline({ paused: true })
    .addLabel("emerge", 0)
    .to(
      values,
      {
        travel: 1,
        duration: arcSeconds,
        ease: "none",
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
    if (clock.elapsed < arcSeconds || (kind === "sun" && !arrived)) {
      const pose = orbitPose(kind, values.travel, bounds.current);
      actor.style.transform = `translate3d(${pose.x.toFixed(2)}px,${pose.y.toFixed(2)}px,0) scale(${pose.scale.toFixed(4)})`;
      if (kind === "sun") {
        const trailingTime = Math.max(0, Math.min(1, (clock.elapsed - CORONA_LAG_SECONDS) / arcSeconds));
        paintCoronaWake(actor, pose, orbitPose(kind, trailingTime, bounds.current));
      }
    } else
      actor.style.transform =
        "scale(" + bounds.current.diameter / BODY_SIZE + ")";
    if (kind === "sun") {
      const remaining = Math.max(0, 1 - clock.elapsed / end);
      actor.style.setProperty(
        "--sunrise-tint",
        String(Math.pow(remaining, 0.76)),
      );
    }
    if (!arrived && clock.elapsed >= end) {
      arrived = true;
      onArrival();
    }
    const phase = clock.elapsed < ENTRY_SECONDS ? "entering" : "settled";
    if (actor.dataset.phase !== phase) actor.dataset.phase = phase;
    clock.paint?.(clock.elapsed, clock.turn);
    if (clock.elapsed < end) frame = requestAnimationFrame(draw);
    else timer = setTimeout(draw, 1000 / (clock.paint ? 15 : 2));
  }
  draw();
  return () => {
    sequence.kill();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
}
