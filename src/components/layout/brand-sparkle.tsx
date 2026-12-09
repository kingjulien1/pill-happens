"use client";

import { useEffect, useState, type CSSProperties } from "react";
import styles from "./brand-sparkle.module.css";

function nextSpark(sequence: number) {
  // At peak scale the rotating 25px square fits inside a 19px radius.
  // Reserve another 3.2px for the flying rays and 1px of clear space.
  const quadrant = Math.floor(Math.random() * 4);
  const angle = ((quadrant * 90 + 43 + Math.random() * 4) * Math.PI) / 180;
  const radius = 23.2 + Math.random() * 0.15;
  return {
    sequence,
    style: {
      "--spark-x": `${Math.cos(angle) * radius}px`,
      "--spark-y": `${Math.sin(angle) * radius}px`,
      "--spark-angle": `${Math.random() * 40 - 20}deg`,
      "--spark-wait": `${0.85 + Math.random() * 2.1}s`,
    } as CSSProperties,
  };
}

export function BrandSparkle() {
  const [spark, setSpark] = useState<ReturnType<typeof nextSpark> | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSpark(nextSpark(1)));
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!spark) return null;
  return (
    <span
      key={spark.sequence}
      aria-hidden="true"
      className={styles.spark}
      data-brand-spark="twinkle"
      data-first={spark.sequence === 1 || undefined}
      style={spark.style}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget)
          setSpark(nextSpark(spark.sequence + 1));
      }}
    >
      <svg className="size-full" viewBox="-4 -4 8 8" fill="none">
        <path
          className={styles.star}
          fill="currentColor"
          d="M0-2.9Q.38-.43 2.45 0Q.38.43 0 2.9Q-.38.43-2.45 0Q-.38-.43 0-2.9Z"
        />
        <g
          className={styles.burst}
          stroke="currentColor"
          strokeWidth=".52"
          strokeLinecap="round"
        >
          <path d="M0-2v-.94M1.72-.97l.68-.39M1.71 1l.85.49M0 2v.73M-1.72 1l-.85.49M-1.72-1l-.66-.38" />
        </g>
      </svg>
    </span>
  );
}
