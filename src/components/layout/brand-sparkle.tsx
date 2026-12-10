"use client";

import { useEffect, useState, type CSSProperties } from "react";
import styles from "./brand-sparkle.module.css";

// Positions lie inside the broad part of each pocket. Even the burst fits in the fill.
const sites = [
  [29, 25],
  [47, 33],
  [97, 24],
  [102, 39],
  [27, 98],
  [30, 82],
  [95, 98],
  [83, 91],
] as const;

function nextSpark(previous = -1) {
  const offset = 1 + Math.floor(Math.random() * (sites.length - 1));
  const site =
    previous < 0
      ? Math.floor(Math.random() * sites.length)
      : (previous + offset) % sites.length;
  const [x, y] = sites[site];
  return {
    site,
    x: x + Math.random() * 4 - 2,
    y: y + Math.random() * 4 - 2,
    angle: Math.random() * 80 - 40,
    wait: 0.5 + Math.random() * 1.8,
  };
}

export function BrandSparkle() {
  const [spark, setSpark] = useState<ReturnType<typeof nextSpark> | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSpark(nextSpark()));
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!spark) return null;
  return (
    <g
      key={spark.site}
      transform={`translate(${spark.x} ${spark.y}) rotate(${spark.angle})`}
      className={styles.spark}
      data-brand-spark=""
      aria-hidden="true"
      style={{ "--wait": `${spark.wait}s` } as CSSProperties}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget)
          setSpark(nextSpark(spark.site));
      }}
    >
      <path
        className={styles.star}
        fill="currentColor"
        d="M0-8Q.9-1 6.5 0Q1.1.8 0 8Q-.8 1.1-6.5 0Q-1-1 0-8Z"
      />
      {[0, 76, 146, 217, 287].map((angle, i) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <path
            className={styles.ray}
            d={i % 2 ? "M0-3v-1.6" : "M0-3v-2.8"}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );
}
