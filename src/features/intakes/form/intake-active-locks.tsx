import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { toLocalInput, type AppData } from "@/lib/domain";
import {
  activeLockSchedule,
  snapshotTimingIndex,
} from "@/features/timing-rules/calculation/selection-locks";
import {
  intakeRuleLabel,
  intervalText,
  timingScopes,
} from "@/features/timing-rules/timing-rules";
import styles from "./intake-draft-status.module.css";

export function IntakeActiveLocks({ data }: { data: AppData }) {
  const [now, setNow] = useState(Date.now);
  const { active, nextChange } = activeLockSchedule(
    snapshotTimingIndex(data),
    now,
  );
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = Number.isFinite(nextChange)
      ? setTimeout(
          refresh,
          Math.max(0, Math.min(2_147_483_647, nextChange - Date.now())),
        )
      : undefined;
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [nextChange, now]);
  const Icon = active.length ? LockKeyhole : LockKeyholeOpen;
  return (
    <section
      className={styles.card}
      aria-label="Active locks"
      data-intake-active-locks={active.length}
    >
      <span className={styles.mark} aria-hidden="true">
        <Icon size={20} />
      </span>
      <div className={styles.copy}>
        <strong>{active.length ? "Active locks" : "No active locks"}</strong>
        {active.length ? (
          <ul className={styles.locks}>
            {active.map(({ rule, clears }) => (
              <li key={rule.id}>
                <span className={styles.lockName}>
                  {intakeRuleLabel(rule, data.medications)}
                  <small>{timingScopes[rule.scope]}</small>
                </span>
                <span className={styles.lockTime}>
                  <span className="sr-only">Clears at </span>
                  <time dateTime={new Date(clears).toISOString()}>
                    {toLocalInput(
                      new Date(clears),
                      data.settings.timezone,
                    ).slice(11)}
                  </time>
                  <span aria-hidden="true"> / </span>
                  {intervalText(Math.ceil((clears - now) / 60_000))}
                  <span className="sr-only"> remaining</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            {data.timingRules?.length
              ? "No saved intake is inside a timing lock."
              : "Your journal has no timing rules set."}
          </p>
        )}
      </div>
    </section>
  );
}
