"use client";

import { useId, type AnimationEvent, type CSSProperties } from "react";
import { lunarSparkPath, lunarStarPath } from "@/components/icons/lunar-star-paths";
import { useVisibleMotion } from "@/hooks/use-visible-motion";
import { statisticStops } from "./statistics-theme";
import styles from "./circular-statistic.module.css";

const ARC = "M55.653283 184.346717 A91 91 0 1 1 184.346717 184.346717";
// A closed ribbon gives the unfilled portion one crisp cut and a rounded tip,
// including at 0% and for very small remainders near 100%.
function remainderArc(share: number) {
  function point(ratio: number, radius: number) {
    const angle = ((135 + 270 * ratio) * Math.PI) / 180;
    return [
      120 + radius * Math.cos(angle),
      120 + radius * Math.sin(angle),
    ].join(" ");
  }
  const large = 270 * (1 - share) > 180 ? 1 : 0;
  const start = point(share, 98);
  const close = share === 0 ? `A7 7 0 0 1 ${start} Z` : "Z";
  return `M${start} A98 98 0 ${large} 1 ${point(1, 98)} A7 7 0 0 1 ${point(1, 84)} A84 84 0 ${large} 0 ${point(share, 84)} ${close}`;
}
function RingStar({ share }: { share: number }) {
  // Reuse one glyph. Choose its next origin on the filled arc while it is invisible.
  function placeStar(event: AnimationEvent<SVGSVGElement>) {
    if (event.target !== event.currentTarget) return;
    const { style } = event.currentTarget;
    const angle = ((135 + 270 * share * Math.random()) * Math.PI) / 180;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const radius = (91 / 240) * 100;
    const distance = 18 + Math.random() * 10;
    const turn = (18 + Math.random() * 200) * (Math.random() < 0.5 ? -1 : 1);
    style.left = `${50 + x * radius}%`;
    style.top = `${50 + y * radius}%`;
    style.width = `${(7 + Math.random() * 2.4) * 0.44}px`;
    style.setProperty("--drift-x", `${x * distance}px`);
    style.setProperty("--drift-y", `${y * distance}px`);
    style.setProperty("--turn", `${turn}deg`);
    style.setProperty(
      "--starlight",
      Math.random() < 0.5 ? "var(--stat-blue)" : "var(--stat-fuchsia)",
    );
  }
  return (
    <svg
      className={styles.star}
      viewBox="-4 -4 8 8"
      aria-hidden="true"
      onAnimationStart={placeStar}
      onAnimationIteration={placeStar}
    >
      <path d={lunarStarPath} fill="currentColor" />
      <g className={styles.farewell}>
        <circle r="2.7" strokeWidth=".55" />
        <path d={lunarSparkPath} strokeWidth=".9" strokeLinecap="round" />
      </g>
    </svg>
  );
}

type CircularStatisticProps = {
  label: string;
  value: number | null;
  maximum?: number;
  unit?: string;
  caption?: string;
  size?: CSSProperties["maxWidth"];
  animate?: boolean;
  pulseIntervalMs?: number;
  starIntervalMs?: number;
};

export function CircularStatistic({
  label,
  value,
  maximum = 100,
  unit = "%",
  caption,
  size,
  animate = true,
  pulseIntervalMs = 15000,
  starIntervalMs = 3000,
}: CircularStatisticProps) {
  const id = useId();
  const known = value !== null && Number.isFinite(value) && maximum > 0;
  const share = known ? Math.max(0, Math.min(1, value / maximum)) : 0;
  const positive = share > 0;
  const dial = useVisibleMotion(positive && animate);
  return (
    <div
      ref={dial}
      className={styles.dial}
      data-circular-statistic
      role="img"
      aria-label={`${label}: ${known ? value + unit + " out of " + maximum : "not recorded"}${caption ? ", " + caption : ""}`}
      data-active="false"
      data-score-known={known}
      data-score-positive={positive}
      data-score={known ? value : undefined}
      style={
        {
          maxWidth: size,
          "--score-offset": 100 * (1 - share),
          "--echo-cycle": pulseIntervalMs + "ms",
          "--star-cycle": starIntervalMs + "ms",
        } as CSSProperties
      }
    >
      <span className={styles.aura} aria-hidden="true" />
      <span className={styles.echo} aria-hidden="true" />
      <svg className={styles.scene} viewBox="0 0 240 240" aria-hidden="true">
        <defs>
          <filter
            id={`${id}-score-bloom`}
            x="-45%"
            y="-45%"
            width="190%"
            height="190%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="14" />
            <feComponentTransfer result="outerGlow">
              <feFuncA type="linear" slope="0.5" />
            </feComponentTransfer>
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation="6"
              result="nearGlow"
            />
            <feMerge>
              <feMergeNode in="outerGlow" />
              <feMergeNode in="nearGlow" />
            </feMerge>
          </filter>
          <filter
            id={`${id}-score-corona`}
            x="-25%"
            y="-25%"
            width="150%"
            height="150%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
          <linearGradient
            id={`${id}-score-pigment`}
            x1="15"
            y1="195"
            x2="211"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            {statisticStops.map((stop) => (
              <stop key={stop.at} offset={stop.at} stopColor={stop.color} />
            ))}
          </linearGradient>
        </defs>
        <circle className={styles.innerOrbit} cx="120" cy="120" r="75" />
        <g className={styles.ticks}>
          {Array.from({ length: 13 }, (_, index) => (
            <path
              key={index}
              d="M120 12v3"
              transform={`rotate(${225 + index * 22.5} 120 120)`}
            />
          ))}
        </g>
        <path className={styles.track} d={ARC} />
        <g className={styles.filled}>
          <g className={styles.arcGlow}>
            <path
              className={`${styles.progress} ${styles.bloom}`}
              d={ARC}
              pathLength="100"
              stroke={`url(#${id}-score-pigment)`}
              filter={`url(#${id}-score-bloom)`}
            />
            <path
              className={`${styles.progress} ${styles.glow}`}
              d={ARC}
              pathLength="100"
              stroke={`url(#${id}-score-pigment)`}
              filter={`url(#${id}-score-corona)`}
            />
          </g>
          <path
            className={`${styles.progress} ${styles.arc}`}
            d={ARC}
            pathLength="100"
            stroke={`url(#${id}-score-pigment)`}
          />
        </g>
        {known && share < 1 && (
          <path
            d={remainderArc(share)}
            fill="#f6f7ff"
            stroke="#151321"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        )}
      </svg>
      {positive && <RingStar share={share} />}
      <div className={styles.copy}>
        <span className={styles.scoreLabel}>{label}</span>
        <div className={styles.number}>
          <strong>{known ? value : "—"}</strong>
          {known && unit && <span>{unit}</span>}
        </div>
        {caption && <span className={styles.caption}>{caption}</span>}
      </div>
      <span className={styles.foot} aria-hidden="true">
        Out of {maximum}
      </span>
    </div>
  );
}
