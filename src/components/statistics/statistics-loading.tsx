"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
} from "react";
import { RefreshCw } from "lucide-react";
import { statisticColors, statisticStops } from "./statistics-theme";
import motion from "./statistics-loading.module.css";

// Project the moving tip onto the SVG's diagonal gradient in circle space.
function arcTipColor(progress: number) {
  const angle = (progress * Math.PI) / 50;
  const position = (2 + Math.cos(angle) + Math.sin(angle)) / 4;
  const upper = statisticStops.findIndex((stop) => stop.at >= position);
  const from = statisticStops[upper - 1];
  const to = statisticStops[upper];
  const weight = (100 * (position - from.at)) / (to.at - from.at);
  return `color-mix(in srgb, ${from.color}, ${to.color} ${weight}%)`;
}

function waveColor(progress: number) {
  const tip = arcTipColor(progress);
  const accent =
    statisticStops[Math.floor(Math.random() * statisticStops.length)].color;
  return `color-mix(in srgb, ${tip}, ${accent})`;
}

function LoadingPulse({
  delay = 0,
  onBirth,
}: {
  delay?: number;
  onBirth: (event: AnimationEvent<HTMLSpanElement>) => void;
}) {
  const spokes = 6;
  return (
    <span
      aria-hidden="true"
      className={motion.emission}
      style={{ "--pulse-delay": delay + "ms" } as CSSProperties}
    >
      <span
        className={motion.wave}
        onAnimationStart={onBirth}
        onAnimationIteration={onBirth}
      />
      <svg
        className={motion.sparks}
        viewBox="-80 -80 160 160"
        focusable="false"
      >
        {Array.from({ length: spokes }, (_, i) => (
          <g key={i} transform={`rotate(${(i * 360) / spokes})`}>
            <g
              className={motion.flight}
              style={{ "--drift": i % 2 ? "-4px" : "4px" } as CSSProperties}
            >
              <path className={motion.trail} d="M0 5 Q-1 1 0 -3" />
              {i % 2 === 0 ? (
                <path
                  className={motion.glint}
                  d="M0 -3 Q.5 -.5 2.5 0 Q.5 .5 0 3 Q-.5 .5 -2.5 0 Q-.5 -.5 0 -3Z"
                />
              ) : (
                <circle className={motion.glint} r="1.25" />
              )}
            </g>
          </g>
        ))}
      </svg>
    </span>
  );
}

// Each quarter of the dial straightens into the next part of the printed trace.
// Matching cubic segments let WebKit and Chromium interpolate the same shape.
const traceSegments = [
  ["M16 80 C16 45 45 16 80 16", "M39 87 C45 87 49 87 54 87", "blue"],
  ["M80 16 C115 16 144 45 144 80", "M54 87 C59 87 59 65 65 65", "indigo"],
  ["M144 80 C144 115 115 144 80 144", "M65 65 C72 65 71 96 81 96", "fuchsia"],
  ["M80 144 C45 144 16 115 16 80", "M81 96 C91 96 90 76 101 76", "pink"],
] as const;

function LoadingUnfold() {
  return (
    <svg
      className={motion.print}
      viewBox="0 0 160 160"
      aria-hidden="true"
      focusable="false"
    >
      <g className={motion.paper}>
        <path d="M37 24 H98 L120 46 V135 H37 Q31 135 31 129 V30 Q31 24 37 24Z" />
        <path className={motion.crease} d="M98 24 V42 Q98 46 102 46 H120" />
      </g>
      <g className={motion.printLines} fill="none" strokeLinecap="round">
        <path d="M42 43h28 M42 51h15 M42 111h60 M42 119h38" />
      </g>
      <g className={motion.trace} fill="none" strokeLinecap="round">
        {traceSegments.map(([arc, line, color]) => (
          <path key={color} d={arc} stroke={statisticColors[color]}>
            <animate
              attributeName="d"
              from={arc}
              to={line}
              dur="0.55s"
              fill="freeze"
              calcMode="spline"
              keyTimes="0;1"
              keySplines=".54 0 .12 1"
            />
          </path>
        ))}
      </g>
      <path className={motion.inkCheck} pathLength="1" d="m99 57 4 4 9-10" />
    </svg>
  );
}

type Phase =
  "waiting" | "enter" | "scan" | "complete" | "unfold" | "interrupted";
export type LoadingWork = (
  signal: AbortSignal,
  progress: (percent: number) => void,
) => Promise<void>;
type Settings = {
  delayMs?: number;
  entryMs?: number;
  minimumMs?: number;
  pulseMs?: number;
  completionHoldMs?: number;
  unfoldMs?: number;
  interruptMs?: number;
};

type LoadingProps = {
  label: string;
  readyLabel: string;
  interruptedLabel?: string;
  onComplete: () => void;
  size?: CSSProperties["width"];
  layout?: "dialog" | "inline";
  timing?: Settings;
} & (
  | { work: LoadingWork; onError: (reason: unknown) => void }
  | { work?: undefined; onError?: never }
);

/** Mount with a new key for each request. Work begins after entrance and is aborted on unmount. */
export function StatisticsLoading({
  work,
  label,
  readyLabel,
  interruptedLabel = "Loading interrupted",
  onComplete,
  onError,
  size,
  layout = "inline",
  timing,
}: LoadingProps) {
  const gradient = useId();
  const ring = useRef<HTMLDivElement>(null);
  const number = useRef<HTMLOutputElement>(null);
  const gauge = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [phase, setPhase] = useState<Phase>("waiting");
  const {
    delayMs = 500,
    entryMs = 500,
    minimumMs = 850,
    pulseMs = 500,
    completionHoldMs = 150,
    unfoldMs = 980,
    interruptMs = 360,
  } = timing ?? {};
  const run = useEffectEvent(
    async (signal: AbortSignal, update: (value: number) => void) => {
      await work?.(signal, update);
    },
  );
  const finish = useEffectEvent(onComplete);
  const fail = useEffectEvent((reason: unknown) => onError?.(reason));

  useEffect(() => {
    const controller = new AbortController();
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let timer = 0,
      frame = 0;
    let target = 12,
      shown = 0,
      velocity = 0,
      angle = 0,
      lastNumber = -1;
    let outcome: { ok: true } | { ok: false; reason: unknown } | undefined;
    function scan() {
      setPhase("scan");
      const start = performance.now();
      let previous = start;
      run(controller.signal, (percent) => {
        if (Number.isFinite(percent))
          target = Math.max(target, Math.min(96, percent));
      }).then(
        () => {
          outcome = { ok: true };
        },
        (reason: unknown) => {
          outcome = { ok: false, reason };
        },
      );

      function paint(now: number) {
        const elapsed = now - start;
        if (outcome?.ok && (reduced || elapsed >= minimumMs)) target = 100;
        const dt = Math.min((now - previous) / 1000, 0.25);
        previous = now;
        const wave = 0.58 + 0.42 * Math.cos(shown * 0.48);
        const desired = Math.min(64, (target - shown) * 3.8) * wave;
        velocity += (desired - velocity) * (1 - Math.exp(-7 * dt));
        shown = reduced ? target : Math.min(target, shown + velocity * dt);
        if (target - shown < 0.14) shown = target;
        if (shown !== progress.current) {
          progress.current = shown;
          ring.current?.style.setProperty("--tip-color", arcTipColor(shown));
          ring.current?.style.setProperty("--offset", String(100 - shown));
          ring.current?.style.setProperty("--filled", shown > 0 ? "1" : "0");
        }
        angle = (angle + (120 + velocity * 8) * dt) % 360;
        if (!reduced) ring.current?.style.setProperty("--angle", angle + "deg");
        const rounded = Math.floor(shown);
        if (rounded !== lastNumber) {
          if (number.current) number.current.textContent = String(rounded);
          gauge.current?.setAttribute("aria-valuenow", String(rounded));
          lastNumber = rounded;
        }
        if (outcome && !outcome.ok && (reduced || elapsed >= minimumMs)) {
          const { reason } = outcome;
          setPhase("interrupted");
          timer = window.setTimeout(
            () => fail(reason),
            reduced ? 0 : interruptMs,
          );
        } else if (outcome?.ok && shown === 100) {
          setPhase("complete");
          timer = window.setTimeout(
            () => {
              if (reduced) return finish();
              setPhase("unfold");
              timer = window.setTimeout(() => finish(), unfoldMs);
            },
            reduced ? 0 : completionHoldMs,
          );
        } else {
          frame = requestAnimationFrame(paint);
        }
      }
      frame = requestAnimationFrame(paint);
    }
    timer = window.setTimeout(
      () => {
        setPhase("enter");
        timer = window.setTimeout(scan, reduced ? 0 : entryMs);
      },
      reduced ? 0 : delayMs,
    );
    return () => {
      controller.abort();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [delayMs, entryMs, minimumMs, completionHoldMs, interruptMs, unfoldMs]);
  const launchPulse = (event: AnimationEvent<HTMLSpanElement>) => {
    const emission = event.currentTarget.parentElement;
    if (!emission) return;
    emission.style.color = waveColor(progress.current);
    emission.style.setProperty("--bearing", progress.current * 3.6 + "deg");
  };
  return (
    <div
      className={motion.stage}
      data-statistics-loading
      data-layout={layout}
      data-phase={phase}
    >
      <div
        className={motion.dial}
        ref={ring}
        style={
          {
            "--entry-time": entryMs + "ms",
            "--unfold-time": unfoldMs + "ms",
            "--interrupt-time": interruptMs + "ms",
            "--tip-color": arcTipColor(0),
            "--dial-size": typeof size === "number" ? size + "px" : size,
            "--pulse-period": pulseMs * 3 + "ms",
          } as CSSProperties
        }
      >
        <div
          className={motion.gauge}
          role="progressbar"
          ref={gauge}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
        >
          {(phase === "scan" || phase === "interrupted") &&
            [0, 1, 2].map((index) => (
              <LoadingPulse
                key={index}
                delay={index * pulseMs}
                onBirth={launchPulse}
              />
            ))}
          <svg
            className={motion.scene}
            viewBox="0 0 160 160"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id={gradient}
                x1="0"
                x2="1"
                y1="0"
                y2="1"
                gradientUnits="objectBoundingBox"
                colorInterpolation="sRGB"
              >
                {statisticStops.map((stop) => (
                  <stop key={stop.at} offset={stop.at} stopColor={stop.color} />
                ))}
              </linearGradient>
            </defs>
            <circle className={motion.track} cx="80" cy="80" r="64" />
            <g stroke={`url(#${gradient})`} transform="rotate(-90 80 80)">
              <circle
                className={motion.glow}
                cx="80"
                cy="80"
                r="64"
                pathLength="100"
              />
              <circle
                className={motion.arc}
                cx="80"
                cy="80"
                r="64"
                pathLength="100"
              />
            </g>
          </svg>
          <div className={motion.value} aria-hidden="true">
            <output ref={number} aria-live="off">
              0
            </output>
            <small>%</small>
          </div>
          <div className={motion.hub}>
            <RefreshCw aria-hidden="true" strokeWidth={3.17} />
          </div>
        </div>
        {phase === "unfold" && <LoadingUnfold />}
      </div>
      <p role="status">
        {phase === "unfold" || phase === "complete"
          ? readyLabel
          : phase === "interrupted"
            ? interruptedLabel
            : label}
      </p>
    </div>
  );
}
