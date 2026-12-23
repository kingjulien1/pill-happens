import { Clock, LockKeyholeOpen } from "lucide-react";
import { useRuleClock } from "./use-rule-clock";
import { elapsedLabel } from "./current-lock";
import { ClockTime } from "./timing-values";
import styles from "./timing-status.module.css";

function TimeDetail({ at, clock, zone, label, cleared = false }: {
  at: number; clock: number; zone: string; label: string; cleared?: boolean;
}) {
  const Icon = cleared ? LockKeyholeOpen : Clock;
  return (
    <span className={styles.clearedDetail}>
      <Icon aria-hidden />
      <span>{label}</span>
      <strong><ClockTime at={at} zone={zone} showDay /> / {elapsedLabel(clock - at)} ago</strong>
    </span>
  );
}

/** Use the same timestamp and live elapsed-time pair for recorded and cleared events. */
export function ClearedStatus({ name, takenAt, clears, now, zone }: {
  name: string; takenAt?: number; clears: number; now: number; zone: string;
}) {
  const clock = useRuleClock(Infinity, now, now - clears >= 3_600_000 ? 60_000 : 1000);
  return (
    <div className={styles.cleared} data-history={takenAt !== undefined || undefined}>
      {takenAt === undefined ? <span className={styles.subjectName}>{name}</span> :
        <TimeDetail at={takenAt} clock={clock} zone={zone} label={name} />}
      <span aria-hidden>·</span>
      <TimeDetail at={clears} clock={clock} zone={zone} label="Lock Cleared Since" cleared />
    </div>
  );
}
