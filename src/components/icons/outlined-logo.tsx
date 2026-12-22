/** Shared silhouette, optical sizing and accessible SVG surface for the outlined logos. */
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import styles from "./branding-outlined.module.css";

export type OutlinedLogoProps = Omit<ComponentProps<"svg">, "children"> & {
  /** Sets both dimensions. Individual width and height attributes can override it. */
  size?: number | string;
  /** Animate the mark around its center, respecting reduced motion. */
  animated?: boolean | "fold" | "breathe";
};

const perimeter =
  "M64 22 C37 -5 7 3 6 28 C5 40 14 51 23 63 C-4 86 0 119 25 123 C40 126 53 114 64 104 C90 132 120 127 123 102 C125 89 114 76 105 63 C132 39 127 8 103 5 C87 2 75 12 64 22 Z";

/**
 * Inherits the surrounding text color. Use size, strokeWidth (16 by default
 * in the 144-unit viewBox), or native SVG props for paint, rotation and styling.
 * Decorative by default. Supply aria-label or aria-labelledby for standalone use.
 */
export function OutlinedLogo({
  children,
  size = "1em",
  animated = false,
  strokeWidth = 16,
  style,
  ...props
}: OutlinedLogoProps & { children: ReactNode }) {
  const named = Boolean(props["aria-label"] || props["aria-labelledby"]);
  return (
    <svg
      overflow={animated ? "visible" : undefined}
      viewBox={animated === "fold" || animated === "breathe" ? "-8 -9 144 144" : "-8 -8 144 144"}
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      style={animated === "breathe" ? { "--logo-stroke": strokeWidth, ...style } as CSSProperties : style}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      aria-hidden={named ? undefined : true}
      role={named ? "img" : undefined}
      {...props}
    >
      <g className={animated === true ? styles.pinwheel : animated ? styles[animated] : undefined}>
        <path className={styles.perimeter} d={perimeter} />
        {children}
      </g>
    </svg>
  );
}
