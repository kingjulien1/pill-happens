import { useEffect, useState } from "react";
import {
  receiptLineParts,
  type ReceiptLineFields,
} from "@/features/notifications/lib/intake-notification-text";
import { intervalText } from "@/features/timing-rules/timing-rules";
import styles from "./receipt-day-preview.module.css";

export function IntakeReceiptLine(record: ReceiptLineFields) {
  const { lockedUntil, lockLabel } = record;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!lockedUntil || lockedUntil <= now) return;
    const remaining = lockedUntil - Date.now();
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, remaining % 60_000 || 60_000));
    return () => clearTimeout(timer);
  }, [lockedUntil, now]);
  const line = receiptLineParts(record, now);
  if (!line) return null;
  return (
    <span className={styles.receiptLine}>
      {line.quantity} × {line.strength}
      {line.until && lockedUntil && (
        <>
          <span className={styles.receiptSeparator}> · </span>
          locked {lockLabel && lockLabel + " "}
          <span className={styles.lockClock}>{intervalText(Math.ceil((lockedUntil - now) / 60_000))} / {line.until}</span>
        </>
      )}
    </span>
  );
}
