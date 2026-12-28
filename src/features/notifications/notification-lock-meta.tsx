import { useEffect, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { toLocalInput } from "@/lib/domain";
import { intervalText } from "@/features/timing-rules/timing-rules";

export type NoticeLock = {
  lockedUntil: number;
  timeZone: string;
  label: string;
};
export function NotificationLockMeta({
  lockedUntil,
  timeZone,
  label,
}: NoticeLock) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!lockedUntil || lockedUntil <= now) return;
    const refresh = () => setNow(Date.now());
    const remaining = lockedUntil - Date.now();
    const timer = setTimeout(
      refresh,
      remaining > 0 ? remaining % 60_000 || 60_000 : 0,
    );
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [lockedUntil, now]);

  const end = new Date(lockedUntil);
  const cleared = now >= lockedUntil;

  return (
    <span className="notice-lock" data-active={!cleared}>
      <span className="notice-lock-reading">
        <span className="notice-lock-dot" aria-hidden="true">
          ·
        </span>
        <span className="sr-only">
          {cleared ? "Cleared at " : "Clears at "}
        </span>
        <LockKeyhole size={11} className="notice-lock-clock" aria-hidden />
        <time className="notice-lock-clock" dateTime={end.toISOString()}>
          {toLocalInput(end, timeZone).slice(11)}
        </time>
        <span className="notice-lock-clock" aria-hidden="true">
          /
        </span>
        <span className="notice-lock-clock">
          {cleared ? (
            "cleared"
          ) : (
            <>
              {intervalText(Math.ceil((lockedUntil - now) / 60_000)).replace(" ", "")}
              <span className="sr-only"> remaining</span>
            </>
          )}
        </span>
      </span>
      {cleared ? (
        <span className="notice-meta-label">lock for {label}</span>
      ) : (
        <span className="notice-lock-label" title={`${label} lock`}>
          <span className="notice-lock-target">{label}</span>{" "}lock
        </span>
      )}
    </span>
  );
}
