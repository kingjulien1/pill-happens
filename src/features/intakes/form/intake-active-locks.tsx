"use client";

import { ChevronDown, LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
import styles from "./intake-draft-picker.module.css";

export function useActiveIntakeLocks(data: AppData) {
  const [now, setNow] = useState(Date.now);
  const schedule = useMemo(
    () => activeLockSchedule(snapshotTimingIndex(data), now),
    [data, now],
  );
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = Number.isFinite(schedule.nextChange)
      ? setTimeout(
          refresh,
          Math.max(
            0,
            Math.min(2_147_483_647, schedule.nextChange - Date.now()),
          ),
        )
      : undefined;
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [schedule]);
  return { active: schedule.active, now };
}

export function IntakeActiveLocks({
  data,
  schedule,
}: {
  data: AppData;
  schedule: ReturnType<typeof useActiveIntakeLocks>;
}) {
  const { active, now } = schedule;
  const Icon = active.length ? LockKeyhole : LockKeyholeOpen;
  return (
    <details className={styles.shelf} data-intake-active-locks={active.length}>
      <summary className={styles.toggle}>
        <Icon aria-hidden />
        Active locks <b>{active.length}</b>
        <ChevronDown aria-hidden />
      </summary>
      <div className={styles.panel}>
        {active.length ? (
          active.map(({ rule, clears }) => (
            <div className={styles.lockRow} key={rule.id}>
              <span>
                <strong>{intakeRuleLabel(rule, data.medications)}</strong>
                <small>{timingScopes[rule.scope]}</small>
              </span>
              <span>
                <time dateTime={new Date(clears).toISOString()}>
                  Until{" "}
                  {toLocalInput(new Date(clears), data.settings.timezone).slice(
                    11,
                  )}
                </time>
                <small>
                  {intervalText(Math.ceil((clears - now) / 60000))} left
                </small>
              </span>
            </div>
          ))
        ) : (
          <p>
            {data.timingRules?.length
              ? "No active locks right now."
              : "No timing rules are set."}
          </p>
        )}
      </div>
    </details>
  );
}
