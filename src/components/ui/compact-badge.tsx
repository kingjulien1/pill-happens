import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";
import styles from "./compact-badge.module.css";

type CompactBadgeProps = ComponentPropsWithoutRef<"span"> & {
  variant?: "pill" | "inline";
};

/** A noninteractive card value. Pills sit on the rim, inline values follow surrounding typography. */
export function CompactBadge({ variant = "pill", className, ...props }: CompactBadgeProps) {
  return <span {...props} className={cn(styles.badge, variant === "pill" && styles.pill, className)} />;
}
