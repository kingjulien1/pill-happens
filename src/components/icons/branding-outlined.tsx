/** Single-stroke artwork for the four-pocket Pill Happens brand mark. */
import type { ComponentProps } from "react";

import styles from "./branding-outlined.module.css";

/** Both placements share the same drawing and optical weight in viewBox units. */
export const intakeBrandSize = 25 * (1 + 1 / 7.75);
export const intakeBrandStroke = 16 * (1 - 1 / 6);
export const headerBrandSize = 44 * 0.74 * 0.875;

type BrandingOutlinedProps = Omit<ComponentProps<"svg">, "children"> & {
  /** Sets both dimensions. Individual width and height attributes can override it. */
  size?: number | string;
  /** Wind the four seams around their shared center in a continuous loop. */
  animated?: boolean;
};

const perimeter =
  "M64 22 C37 -5 7 3 6 28 C5 40 14 51 23 63 C-4 86 0 119 25 123 C40 126 53 114 64 104 C90 132 120 127 123 102 C125 89 114 76 105 63 C132 39 127 8 103 5 C87 2 75 12 64 22 Z";
const seam = "M64 22 C83 40 94 69 70 66 Q67 65 64 63";

// Rotating one shared edge per pocket keeps adjacent outlines from doubling up.
const artwork = (
  <>
    <path d={perimeter} />
    {[0, 90, 180, 270].map((turn) => (
      <g key={turn} transform={`rotate(${turn} 64 63)`}>
        <path className={styles.seam} d={seam} />
      </g>
    ))}
  </>
);

/**
 * Inherits the surrounding text color. Use size, strokeWidth (16 by default
 * in the 144-unit viewBox), or native SVG props for paint, rotation and styling.
 * Decorative by default. Supply aria-label or aria-labelledby for standalone use.
 */
export function BrandingOutlined({
  size = "1em",
  animated = false,
  ...props
}: BrandingOutlinedProps) {
  const named = Boolean(props["aria-label"] || props["aria-labelledby"]);
  return (
    <svg
      overflow={animated ? "visible" : undefined}
      viewBox="-8 -8 144 144"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      aria-hidden={named ? undefined : true}
      role={named ? "img" : undefined}
      {...props}
    >
      <g className={animated ? styles.pinwheel : undefined}>{artwork}</g>
    </svg>
  );
}
