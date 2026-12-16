import type { ComponentProps, CSSProperties } from "react";
import styles from "./notice-section.module.css";

/** A quiet glass notice. Set tint to a CSS color and tintOpacity between 0 and 1. */
export function NoticeSection({
  tint,
  tintOpacity = 0.14,
  style,
  className = "",
  ...props
}: ComponentProps<"aside"> & { tint?: string; tintOpacity?: number }) {
  return (
    <aside
      {...props}
      className={`${styles.notice} ${className}`}
      style={
        {
          "--notice-tint": tint,
          "--notice-opacity": Number.isFinite(tintOpacity)
            ? Math.min(1, Math.max(0, tintOpacity))
            : 0.14,
          ...style,
        } as CSSProperties
      }
    />
  );
}
