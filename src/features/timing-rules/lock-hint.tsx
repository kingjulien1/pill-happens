import { compactText } from "@/lib/compact-text";
import { AnimatedLockButton } from "@/components/buttons/animated-lock-button";
import { toLocalInput } from "@/lib/domain";
import { TimingSubjectGlyph } from "./timing-subject-glyph";
import { CurrentLock } from "./current-lock";
import { type LockPreview } from "./timing-rules";
import styles from "./lock-hint.module.css";

type MessageProps = {
  remaining: number;
  preview: LockPreview;
  timezone: string;
  subjectName: string;
  medicationIcon?: string;
};

function LockMessage({
  preview,
  timezone,
  subjectName,
  medicationIcon,
}: Omit<MessageProps, "remaining">) {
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
  return (
    <>
      {subject} ·{" "}
      {next ? (
        <>This entry would overlap the log at {time(next.at)}.</>
      ) : prior ? (
        <>
          The {time(prior.at)} log locked entries until {time(prior.clears)}.
        </>
      ) : (
        <>This time falls within the rule’s lock period.</>
      )}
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
          {remaining > 0 && (
            <div className={styles.liveLock}>
              <CurrentLock remaining={remaining} />
            </div>
          )}
          <LockMessage {...message} />
        </div>
      </div>
      <AnimatedLockButton
        unlocked={unlocked}
        className={styles.badge}
        aria-label={action}
        aria-describedby={id}
        disabled={disabled}
        onClick={onToggle}
      />
    </div>
  );
}
