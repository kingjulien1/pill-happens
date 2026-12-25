import { LockKeyhole } from "lucide-react";
import { AnimatedLockButton } from "@/components/buttons/animated-lock-button";
import { toLocalInput } from "@/lib/domain";
import { intervalText, type LockPreview } from "./timing-rules";
import styles from "./lock-hint.module.css";

export function LockHint({
  id,
  unlocked,
  disabled,
  onToggle,
  remaining,
  currentDeadline,
  preview,
  timezone,
  subjectName,
}: {
  id: string;
  unlocked: boolean;
  disabled: boolean;
  onToggle: () => void;
  remaining: number;
  currentDeadline?: number;
  preview: LockPreview;
  timezone: string;
  subjectName: string;
}) {
  const { prior, next, at } = preview;
  const local = (instant: number) => toLocalInput(new Date(instant), timezone);
  const selected = local(at);
  const showTime = (instant: number) => {
    const value = local(instant);
    return (
      <time dateTime={new Date(instant).toISOString()}>
        {value.slice(0, 10) === selected.slice(0, 10)
          ? value.slice(11)
          : value.replace("T", " · ")}
      </time>
    );
  };
  return (
    <div className={styles.hint} data-intake-lock-hint data-unlocked={unlocked}>
      <div role="tooltip" id={id} className={styles.surface}>
        <p className={styles.headline}>
          <strong className={styles.subject}>
            <LockKeyhole aria-hidden />
            {subjectName} Lock
          </strong>
          <span className={styles.dot} aria-hidden>
            ·
          </span>
          {remaining > 0 && currentDeadline !== undefined ? (
            <>
              clears at{" "}
              <strong className={styles.interval}>
                {local(currentDeadline).slice(11)}
              </strong>
              {" with "}
              <strong className={styles.interval} data-current-lock>
                {remaining < 60_000
                  ? "<1m"
                  : intervalText(Math.floor(remaining / 60_000))}
              </strong>{" "}
              left
            </>
          ) : (
            <>overlap at the selected time</>
          )}
        </p>
        <p className={styles.detail}>
          {next ? (
            <>
              This draft overlaps {next.entry.medicationName} at{" "}
              {showTime(next.at)}.
            </>
          ) : prior ? (
            <>
              Earlier log · {prior.entry.medicationName} at {showTime(prior.at)}{" "}
              · locked until {showTime(prior.clears)}.
            </>
          ) : (
            <>The selected time falls inside this logging rule.</>
          )}
          {unlocked && <> Override applies to this entry only.</>}
        </p>
      </div>
      <AnimatedLockButton
        unlocked={unlocked}
        className={styles.badge}
        aria-label={
          unlocked ? "Restore lock for this entry" : "Unlock for this entry"
        }
        aria-describedby={id}
        disabled={disabled}
        onClick={onToggle}
      />
    </div>
  );
}
