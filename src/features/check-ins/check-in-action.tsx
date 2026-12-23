import { ArrowRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import styles from "./check-in-action.module.css";

/** Shared trailing glyph for the report actions, draft, and Evening Check-In. */
export function ReportActionArrow({ forward = false }: { forward?: boolean }) {
  const Arrow = forward ? ArrowRight : ArrowUpRight;
  return (
    <Arrow
      className={styles.arrow}
      size={21}
      strokeWidth={2.2}
      aria-hidden="true"
    />
  );
}

export function EmeraldCheckInAction({
  icon: Icon,
  title,
  detail,
  type = "button",
  ...button
}: Omit<
  ComponentPropsWithoutRef<"button">,
  "title" | "className" | "children"
> & {
  icon: LucideIcon;
  title: string;
  detail?: ReactNode;
}) {
  return (
    <button {...button} type={type} className={styles.card}>
      <span className={styles.icon}>
        <Icon size={21} strokeWidth={2.2} aria-hidden="true" />
      </span>
      <span className={styles.copy}>
        <strong>{title}</strong>
        {detail && <span>{detail}</span>}
      </span>
      <ReportActionArrow forward={type === "submit"} />
    </button>
  );
}
