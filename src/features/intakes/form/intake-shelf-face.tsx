import { ChevronDown, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { formatDay, toLocalInput } from "@/lib/domain";
import styles from "./intake-draft-picker.module.css";

/** Shared contents for a button or native summary. The parent owns disclosure and focus. */
export function IntakeShelfFace({
  Icon,
  label,
  count,
  title,
  detail,
}: {
  Icon: LucideIcon;
  label: string;
  count: number;
  title: string;
  detail?: ReactNode;
}) {
  return (
    <>
      <span className={styles.emblem}>
        <Icon aria-hidden />
      </span>
      <span className={styles.faceCopy}>
        <span className={styles.kicker}>
          {label}
          <b>{count}</b>
        </span>
        <strong>{title}</strong>
        {detail && <span className={styles.faceDetail}>{detail}</span>}
      </span>
      <ChevronDown className={styles.chevron} aria-hidden />
    </>
  );
}

/** Qualify a clock time with a date whenever it falls outside the current journal-local date. */
export function shelfTimestamp(instant: number, timezone: string, now: number) {
  const local = toLocalInput(new Date(instant), timezone);
  const day = local.slice(0, 10);
  const time = local.slice(11);
  const today = toLocalInput(new Date(now), timezone).slice(0, 10);
  if (day === today) return time;
  return (
    formatDay(day, {
      weekday: undefined,
      day: "numeric",
      month: "short",
      year: day.slice(0, 4) !== today.slice(0, 4) ? "numeric" : undefined,
    }) +
    " · " +
    time
  );
}
