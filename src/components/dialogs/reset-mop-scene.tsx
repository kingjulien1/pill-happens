"use client";

import { useId, useLayoutEffect, useRef, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { DraftMop } from "./draft-mop";
import { RESET_EXIT_MS, RESET_WIPE_MS } from "./use-dialog-sweep-frame";
import styles from "./dialog-reset-sweep.module.css";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => x * x * (3 - 2 * x);
const passes = 5;

// The brush and the wet edge share a contact point. The cloth pushes a lip
// ahead and leaves small beads behind it, which settle as the stroke reverses.
function sweepPose(progress: number) {
  const lane = Math.min(passes - 1, Math.floor(progress * passes));
  const across = progress * passes - lane;
  const direction = lane % 2 === 0 ? 1 : -1;
  const pressure = Math.sin(Math.PI * across);
  const x = 0.075 + 0.85 * (direction === 1 ? ease(across) : 1 - ease(across));
  const waterline = (at: number) => {
    const behind = direction * (x - at);
    const wake = ease(clamp(0.5 + behind * 2.8)) - 0.5;
    const ripples = Math.sin(at * 27 + lane) * 2.6;
    const beads = Math.pow(Math.max(0, Math.sin(at * 49 + lane * 1.7)), 8) * 10;
    return (
      -12 +
      1030 * progress +
      pressure * (wake * 116 + ripples + beads * clamp(behind * 5))
    );
  };
  return {
    x,
    waterline,
    y: waterline(x) / 1000,
    angle:
      -38 +
      direction * pressure * 33 +
      pressure * Math.sin(across * Math.PI * 4) * 5,
    squash: 1 - pressure * (0.035 + 0.025 * Math.sin(across * Math.PI * 4)),
  };
}

function wetPath(waterline: (x: number) => number) {
  // Midpoint quadratics keep the meniscus round, even on wide dialogs.
  const steps = 80;
  let previous = waterline(0);
  let edge = `M0 ${previous.toFixed(2)}`;
  for (let i = 1; i <= steps; i++) {
    const next = waterline(i / steps);
    edge += ` Q${((i - 1) * 1000) / steps} ${previous.toFixed(2)} ${((i - 0.5) * 1000) / steps} ${((next + previous) / 2).toFixed(2)}`;
    previous = next;
  }
  return edge + ` T1000 ${previous.toFixed(2)}`;
}

export function ResetMopScene() {
  const id = useId();
  const edge = useRef<SVGPathElement>(null);
  const pool = useRef<SVGPathElement>(null);
  const carriage = useRef<HTMLDivElement>(null);
  const mop = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lip = edge.current,
      liquid = pool.current,
      track = carriage.current,
      brush = mop.current;
    if (!lip || !liquid || !track || !brush) return;
    const start = performance.now();
    let frame = 0;
    let edgeComplete = false;
    const draw = (now: number) => {
      const elapsed = now - start;
      const progress = clamp(elapsed / RESET_WIPE_MS);
      const pose = sweepPose(progress);
      let { x, y, angle, squash } = pose;
      let scale = 1;
      if (!edgeComplete) {
        const path = wetPath(pose.waterline);
        lip.setAttribute("d", path);
        liquid.setAttribute("d", path + " V-20 H0 Z");
        edgeComplete = progress === 1;
      }
      if (progress === 1) {
        // Pick the mop up from its last stroke. Follow a high arc, turn once
        // around the socket, then compress the cloth on its final touchdown.
        const arrival = ease(clamp((elapsed - RESET_WIPE_MS) / 1120));
        const arc = Math.sin(Math.PI * arrival);
        x += (0.5 - x) * arrival - 0.07 * arc;
        y += (0.495 - y) * arrival - 0.19 * arc;
        angle += 353 * arrival;
        scale += 0.42 * arrival + 0.13 * arc;
        const rebound = clamp((elapsed - RESET_WIPE_MS - 1120) / 430);
        squash -= 0.17 * Math.sin(2 * Math.PI * rebound) * (1 - rebound);
        const lift = ease(clamp((elapsed - RESET_EXIT_MS + 620) / 620));
        y -= lift * 0.035;
        angle += lift * 9;
        scale -= lift * 0.14;
      }
      track.style.transform = `translate3d(${x * 100}%, ${y * 100}%, 0)`;
      brush.style.transform = `translate(-34%, -84%) rotate(${angle}deg) scale(${scale / squash}, ${scale * squash})`;
      if (elapsed < RESET_EXIT_MS) frame = requestAnimationFrame(draw);
    };
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      className={styles.scene}
      style={
        {
          "--wipe-time": RESET_WIPE_MS + "ms",
          "--stroke-time": RESET_WIPE_MS / passes + "ms",
          "--passes": passes,
          "--exit-time": RESET_EXIT_MS + "ms",
        } as CSSProperties
      }
    >
      <svg
        className={styles.water}
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={id + "-wash"}
            x2="0"
            y2="1"
            gradientUnits="objectBoundingBox"
          >
            <stop className={styles.washTop} />
            <stop offset=".76" className={styles.washMiddle} />
            <stop offset="1" className={styles.washLip} />
          </linearGradient>
          <path id={id + "-pool"} ref={pool} />
          <path id={id + "-edge"} ref={edge} />
          <clipPath id={id + "-clip"}>
            <use href={`#${id}-pool`} />
          </clipPath>
        </defs>
        <use href={`#${id}-pool`} fill={`url(#${id}-wash)`} />
        <g clipPath={`url(#${id}-clip)`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              className={styles.runnel}
              style={{ "--i": i } as CSSProperties}
              d={`M${73 + i * 198} -300 q-8 85 1 152 t-2 172 t3 168 t-1 178 t-3 171 t4 155 t-2 168 t3 169`}
            />
          ))}
        </g>
        <use href={`#${id}-edge`} className={styles.lip} />
        <use href={`#${id}-edge`} className={styles.glint} />
      </svg>
      <div className={styles.carriage} ref={carriage}>
        <div className={styles.mop} ref={mop}>
          <DraftMop compact />
        </div>
      </div>
      <div className={styles.landing} />
      <span className={styles.seal}>
        <Check aria-hidden="true" /> Draft reset
      </span>
    </div>
  );
}
