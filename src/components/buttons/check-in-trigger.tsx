import { ArrowUpRight, type LucideIcon } from "lucide-react";
import type { ReactNode, Ref } from "react";
import styles from "./check-in-trigger.module.css";

type CheckInTriggerProps = {
  id?: string;
  kind?: "goal" | "journal";
  ref?: Ref<HTMLButtonElement>;
  className?: string;
  icon: LucideIcon;
  label: string;
  summary: string;
  summaryIcon?: ReactNode;
  open: boolean;
  onOpen: () => void;
};

export function CheckInTrigger({
  id,
  kind,
  ref,
  className,
  icon: Icon,
  label,
  summary,
  summaryIcon,
  open,
  onOpen,
}: CheckInTriggerProps) {
  return (
    <button
      id={id}
      ref={ref}
      className={[styles.trigger, className].filter(Boolean).join(" ")}
      data-check-in-trigger={kind ?? ""}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onOpen}
    >
      <Icon aria-hidden="true" />
      <strong>{label}</strong>
      {summaryIcon ? (
        <span className={styles.subjectSummary} title={summary}>
          <span className={styles.subjectIcon} aria-hidden="true">{summaryIcon}</span>
          <span className={styles.summaryText}>{summary}</span>
        </span>
      ) : <span className={styles.summary} title={summary}>{summary}</span>}
      <ArrowUpRight aria-hidden="true" />
    </button>
  );
}
