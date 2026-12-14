import { compactText } from "@/lib/compact-text";
import { AnimatedLockButton } from "@/components/buttons/animated-lock-button";
import { toLocalInput } from "@/lib/domain";
import { TimingSubjectGlyph } from "./timing-subject-glyph";
import { CurrentLock, elapsedLabel } from "./current-lock";
import { lockContribution } from "./calculation/readout-history";
import {
  intervalText,
  type TimingWindow,
  type LockPreview,
} from "./timing-rules";
import styles from "./lock-hint.module.css";

type MessageProps = {
  latest?: TimingWindow;
  previousDeadline?: number;
  remaining: number;
  preview: LockPreview;
  timezone: string;
  subjectName: string;
  medicationIcon?: string;
};

function LockMessage({
  latest,
  previousDeadline,
  remaining,
  preview,
  timezone,
  subjectName,
  medicationIcon,
}: MessageProps) {
  const { rule, prior, next, at } = preview;
  const day = toLocalInput(new Date(at), timezone).slice(0, 10);
  function time(instant: number) {
    const local = toLocalInput(new Date(instant), timezone);
    return (
      <strong className={styles.interval}>
        {local.startsWith(day) ? local.slice(11) : local.replace("T", " ")}
      </strong>
    );
  }
  const subject = (
    <strong className={styles.subject}>
      <span className={styles.glyph} aria-hidden="true">
        <TimingSubjectGlyph rule={rule} medicationIcon={medicationIcon} />
      </span>
      <span title={subjectName}>{compactText(subjectName)}</span>
    </strong>
  );
  const active = remaining > 0 ? latest : undefined;
  const contribution =
    active && lockContribution(active.at, active.clears, previousDeadline);
  return (
    <>
      {subject}
      {" · "}
      {active && contribution ? (
        <>
          At {time(active.at)}, you logged{" "}
          <strong>
            {active.entry.quantity}{" "}
            {active.entry.quantity === 1 ? "unit" : "units"}
          </strong>
          . Each unit adds <strong>{intervalText(rule.minutes)}</strong>.
          {contribution.carried > 0 && (
            <>
              {" "}
              You still had{" "}
              <strong>{elapsedLabel(contribution.carried)}</strong> on the
              timer.
            </>
          )}{" "}
          The timer started at{" "}
          <strong>{elapsedLabel(active.clears - active.at)}</strong>
          {active.clears - active.at === rule.minutes * 60_000
            ? ", the rule’s maximum"
            : ""}
          , and clears at {time(active.clears)}.
        </>
      ) : (
        <>The timer is clear now. </>
      )}
      {next ? (
        <> Your selected time overlaps the next log at {time(next.at)}.</>
      ) : prior && prior.entry.id !== active?.entry.id ? (
        <>
          {" "}
          At the selected time, the previous log was locked until{" "}
          {time(prior.clears)}.
        </>
      ) : null}
    </>
  );
}

export function LockHint({
  id,
  unlocked,
  disabled,
  onToggle,
  remaining,
  ...message
}: MessageProps & {
  id: string;
  unlocked: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  const action = unlocked
    ? "Restore lock for this entry"
    : "Unlock for this entry";
  return (
    <div className={styles.hint} data-intake-lock-hint data-unlocked={unlocked}>
      <div role="tooltip" id={id} className={styles.surfaces}>
        <div className={styles.surface}>
          <div className={styles.liveLock}>
            <CurrentLock remaining={remaining} stacked />
          </div>
          <LockMessage {...message} remaining={remaining} />
        </div>
      </div>
      <AnimatedLockButton
        unlocked={unlocked}
        className={styles.badge}
        aria-label={action}
        aria-describedby={id}
        disabled={disabled}
        onClick={onToggle}
      >
        <span className={styles.toggleLabel} aria-hidden="true">
          Press to {unlocked ? "lock" : "unlock"}
        </span>
      </AnimatedLockButton>
    </div>
  );
}
