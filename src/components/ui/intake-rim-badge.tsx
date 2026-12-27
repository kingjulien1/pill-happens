import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./intake-rim-badge.module.css";

type IntakeRimBadgeProps = ComponentPropsWithoutRef<"span"> & {
  children: ReactNode;
  icon: LucideIcon;
  iconSide?: "start" | "end";
};

/**
 * A non-interactive value on the double rim of an intake card. The caller
 * positions the badge or its group so the same face works on either edge.
 *
 * Pass a Lucide component rather than a rendered SVG to keep the optical size
 * and stroke consistent for reminders, quantities and live lock countdowns.
 * Use iconSide to change reading order without mirroring the glyph or text.
 * Native span attributes supply titles and accessible descriptions. Use
 * className or style to override the --rim-badge-* CSS custom properties
 * for ink, face, rim, font size/weight, icon size/stroke, gap and padding.
 */
export function IntakeRimBadge({
  children,
  icon: Icon,
  iconSide = "start",
  className,
  ...props
}: IntakeRimBadgeProps) {
  // The text owns the accessible name. The adjacent glyph is decorative.
  const glyph = <Icon aria-hidden="true" focusable="false" />;
  return (
    <span {...props} className={cn(styles.badge, className)}>
      {iconSide === "start" && glyph}
      {children}
      {iconSide === "end" && glyph}
    </span>
  );
}
