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

export function useActiveIntakeLocks(data: AppData | null) {
  const [now, setNow] = useState(Date.now);
  const schedule = useMemo(
    () => (data ? activeLockSchedule(snapshotTimingIndex(data), now) : null),
    [data, now],
  );
  useEffect(() => {
    if (!schedule) return;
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
  return { active: schedule?.active ?? [], now };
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
  const rows = active.map(({ rule, clears }) => {
    const end = new Date(clears);
    const remaining = intervalText(Math.ceil((clears - now) / 60_000));
    return (
      <li key={rule.id} className={styles.lockRow}>
        <span>
          <strong>{intakeRuleLabel(rule, data.medications)}</strong>
          <small>{timingScopes[rule.scope]}</small>
        </span>
        <span>
          <time dateTime={end.toISOString()}>
            Until {toLocalInput(end, data.settings.timezone).slice(11)}
          </time>
          <small>{remaining} left</small>
        </span>
      </li>
    );
  });
  return (
    <details className={styles.shelf} data-intake-active-locks={active.length}>
      <summary className={styles.toggle}>
        <Icon aria-hidden />
        <span className={styles.toggleText}>
          <strong>Active locks</strong>
          <small>
            {active.length
              ? "Next clears at " +
                toLocalInput(
                  new Date(active[0].clears),
                  data.settings.timezone,
                ).slice(11)
              : "No running timers"}
          </small>
        </span>
        <b>{active.length}</b>
        <ChevronDown aria-hidden />
      </summary>
      <div className={styles.panel}>
        {active.length ? (
          <ul>{rows}</ul>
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
