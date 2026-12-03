import { ArrowUpRight, type LucideIcon } from "lucide-react";
import type { Ref } from "react";
import styles from "./check-in-trigger.module.css";

type CheckInTriggerProps = {
  id?: string;
  ref?: Ref<HTMLButtonElement>;
  className?: string;
  icon: LucideIcon;
  label: string;
  summary: string;
  open: boolean;
  onOpen: () => void;
};

export function CheckInTrigger({
  id,
  ref,
  className,
  icon: Icon,
  label,
  summary,
  open,
  onOpen,
}: CheckInTriggerProps) {
  return (
    <button
      id={id}
      ref={ref}
      className={[styles.trigger, className].filter(Boolean).join(" ")}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onOpen}
    >
      <Icon aria-hidden="true" />
      <strong>{label}</strong>
      <span className={styles.summary} title={summary}>{summary}</span>
      <ArrowUpRight aria-hidden="true" />
    </button>
  );
}
