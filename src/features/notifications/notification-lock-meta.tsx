import { useEffect, useState } from "react";
import type { IntakeSnapshot } from "@/features/intakes/lib/intake-update-preview";
import { receiptLineParts } from "./lib/intake-notification-text";
import { intervalText } from "@/features/timing-rules/timing-rules";

export function NotificationLockMeta({ record }: { record: IntakeSnapshot }) {
  const { lockedUntil } = record;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!lockedUntil || lockedUntil <= now) return;
    const refresh = () => setNow(Date.now());
    const remaining = lockedUntil - Date.now();
    const timer = setTimeout(refresh, remaining > 0 ? remaining % 60_000 || 60_000 : 0);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [lockedUntil, now]);
  const line = receiptLineParts(record, now);
  if (!lockedUntil || !line?.until) return null;
  const label = line.lockLabel || record.name;
  return (
    <span className="notice-lock">
      <span aria-hidden="true">·</span>
      <time className="notice-lock-clock" dateTime={new Date(lockedUntil).toISOString()}>{line.until}</time>
      <span className="notice-lock-name" title={label}>{label}</span>
      <span>lock</span>
      <span className="notice-lock-countdown">
        <span aria-hidden="true">·</span> clears
        <span className="notice-lock-clock">{intervalText(Math.ceil((lockedUntil - now) / 60_000))}</span>
      </span>
    </span>
  );
}
