"use client";

import { CompactBadge } from "@/components/ui/compact-badge";
import { createContext, useContext } from "react";
import { CalendarClock } from "lucide-react";
import { dayKey } from "@/lib/domain";
import styles from "./receipt-day-preview.module.css";

/** Receipt dates use the journal's local 06:00 boundary, including across DST. */
export const ReceiptToday = createContext<string | undefined>(undefined);

export function ReceiptDayOverlay({
  takenAt,
  timeZone,
}: {
  takenAt: string;
  timeZone: string;
}) {
  const today = useContext(ReceiptToday);
  if (!today) return null;
  const day = dayKey(takenAt, timeZone);
  if (day === today) return null;
  return (
    <>
      <span aria-hidden="true" className={styles.dayWash} />
      <CompactBadge className={styles.dayBadge} title={`Journal day · ${day}`}>
        <CalendarClock aria-hidden="true" /> Other day
        <span className="sr-only"> · {day}</span>
      </CompactBadge>
    </>
  );
}
