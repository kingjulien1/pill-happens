import { KeyRound, LockKeyhole } from "lucide-react";
import { toLocalInput } from "@/lib/domain";
import {
  MedicationGlyph,
  MedicationTypeIcon,
} from "@/features/medications/medication-icon";
import { MedicationCategoryGlyph } from "@/features/medications/medication-category-glyph";
import { getMedicationOutlineIcon } from "@/features/medications/lib/medication-appearance";
import type { MedicationCategory } from "@/features/medications/lib/medication-categories";
import type { MedicationType } from "@/features/medications/lib/medication-types";
import { intervalText, type LockPreview } from "./timing-rules";
import styles from "./lock-hint.module.css";

type MessageProps = {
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
}: MessageProps) {
  const { rule, prior, next, at, clears } = preview;
  const day = toLocalInput(new Date(at), timezone).slice(0, 10);
  function time(instant: number) {
    const local = toLocalInput(new Date(instant), timezone);
    return (
      <strong className={styles.interval}>
        {local.startsWith(day) ? local.slice(11) : local.replace("T", " ")}
      </strong>
    );
  }
  function duration(ms: number, highlight = false) {
    const minutes = Math.floor(ms / 60000);
    const label = ms > 0 && minutes === 0 ? "under 1m" : intervalText(minutes);
    return (
      <strong className={highlight ? styles.remaining : styles.interval}>
        {label}
      </strong>
    );
  }
  const subject = (
    <strong className={styles.subject}>
      <span className={styles.glyph} aria-hidden="true">
        {rule.scope === "category" ? (
          <MedicationCategoryGlyph
            category={rule.target as MedicationCategory}
            outline
          />
        ) : rule.scope === "type" ? (
          <MedicationTypeIcon type={rule.target as MedicationType} />
        ) : (
          <MedicationGlyph icon={getMedicationOutlineIcon(medicationIcon)} />
        )}
      </span>
      <span>{subjectName}</span>
    </strong>
  );
  return (
    <>
      {subject} has a maximum logging interval of{" "}
      {duration(rule.minutes * 60000)}.{" "}
      {prior && (
        <>
          The last{" "}
          {rule.scope !== "medication" && (
            <>
              <strong className={styles.interval}>
                {prior.entry.medicationName}
              </strong>{" "}
            </>
          )}
          intake was at {time(prior.at)}, {duration(at - prior.at)} before this
          entry.{" "}
        </>
      )}
      {prior && prior.clears > at && (
        <>Time left on the lock: {duration(prior.clears - at, true)}. </>
      )}
      {next && (
        <>
          The next intake at {time(next.at)} would be{" "}
          {duration(clears - next.at, true)} inside this lock.{" "}
        </>
      )}
      Saving this amount would set the lock to {duration(clears - at)}, until{" "}
      {time(clears)}.
    </>
  );
}

export function LockHint({
  id,
  unlocked,
  disabled,
  onToggle,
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
          <LockMessage {...message} />
          <span className={styles.instruction} aria-live="polite">
            {unlocked
              ? "Unlocked for this entry. Tap the lock to switch back."
              : "Use the key to unlock this entry only."}
          </span>
        </div>
      </div>
      <span className={styles.badge} aria-hidden="true">
        <svg
          className={styles.badgeLock}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="10" width="18" height="12" rx="2" />
          <circle cx="12" cy="16" r="1" />
          <path d="M7 10V7a5 5 0 0 1 10 0v3" />
        </svg>
        <svg
          className={styles.badgeInfo}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          <path d="M10 11.5h2v6m-2 0h4" />
          <circle cx="12" cy="7" r="1.25" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <button
        type="button"
        className={`${styles.badge} ${styles.unlockKey}`}
        aria-label={action}
        aria-describedby={id}
        disabled={disabled}
        onClick={onToggle}
      >
        {unlocked ? <LockKeyhole /> : <KeyRound />}
      </button>
    </div>
  );
}
