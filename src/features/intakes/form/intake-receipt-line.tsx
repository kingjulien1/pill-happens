import { useEffect, useState } from "react";
import {
  receiptLineParts,
  type ReceiptLineFields,
} from "@/features/notifications/lib/intake-notification-text";
import styles from "./receipt-day-preview.module.css";

/** Expire only the lock suffix, including while a notification is paused for reading. */
export function IntakeReceiptLine(record: ReceiptLineFields) {
  const { lockedUntil } = record;
  const [expired, setExpired] = useState<number>();
  useEffect(() => {
    if (!lockedUntil) return;
    const deadline = lockedUntil;
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      const remaining = deadline - Date.now();
      if (remaining <= 0) setExpired(deadline);
      else timer = setTimeout(schedule, Math.min(remaining, 2_147_483_647));
    }
    schedule();
    return () => clearTimeout(timer);
  }, [lockedUntil]);
  const line = receiptLineParts(record);
  if (!line) return null;
  return (
    <span className={styles.receiptLine}>
      <b>{line.time}</b> – <b>{line.quantity}</b> × <b>{line.strength}</b>
      {line.route && " " + line.route}
      {line.until && expired !== lockedUntil && (
        <>
          {" "}
          – locked until <b>{line.until}</b>
        </>
      )}
    </span>
  );
}
