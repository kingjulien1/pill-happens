import { KeyRound, TicketCheck } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  MedicationGlyph,
  MedicationTypeIcon,
} from "@/features/medications/medication-icon";
import { MedicationCategoryGlyph } from "@/features/medications/medication-category-glyph";
import { getMedicationOutlineIcon } from "@/features/medications/lib/medication-appearance";
import type { MedicationCategory } from "@/features/medications/lib/medication-categories";
import type { MedicationType } from "@/features/medications/lib/medication-types";
import { intervalText, type TimingRule } from "./timing-rules";
import styles from "./lock-hint.module.css";

/** Shared copy keeps the Timing info and the save action in sync. */
export function LockMessage({
  rule,
  subjectName,
  medicationIcon,
  beforeNext,
  unlocked,
}: {
  rule: TimingRule;
  subjectName: string;
  medicationIcon?: string;
  beforeNext: boolean;
  unlocked?: boolean;
}) {
  const interval = (
    <strong className={styles.interval}>{intervalText(rule.minutes)}</strong>
  );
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
  return unlocked ? (
    <>
      One-time pass! The {interval} lock for {subject} is off for this entry
      only. Save when you’re ready.
    </>
  ) : (
    <>
      The {subject} logging interval {beforeNext ? "would overlap the next entry" : "is still active"} (limit {interval}). Use the key for this entry.
    </>
  );
}

export function LockHint({
  id,
  rule,
  subjectName,
  medicationIcon,
  beforeNext,
  unlocked,
  disabled,
  onUnlock,
}: {
  id: string;
  rule: TimingRule;
  subjectName: string;
  medicationIcon?: string;
  beforeNext: boolean;
  unlocked: boolean;
  disabled: boolean;
  onUnlock: () => void;
}) {
  const nextFocus = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (unlocked) nextFocus.current?.focus({ preventScroll: true });
    nextFocus.current = null;
  }, [unlocked]);

  return (
    <div className={styles.hint} data-intake-lock-hint data-unlocked={unlocked}>
      <div
        role="tooltip"
        id={id}
        aria-live="polite"
        aria-atomic="true"
        className={styles.surfaces}
      >
        <div className={`${styles.surface} ${styles.lockedFace}`} aria-hidden={unlocked}>
          <span>
            <LockMessage
              {...{ rule, subjectName, medicationIcon, beforeNext }}
            />
          </span>
        </div>
        <div className={`${styles.surface} ${styles.infoFace}`} aria-hidden={!unlocked}>
          <span>
            <LockMessage
              {...{ rule, subjectName, medicationIcon, beforeNext }}
              unlocked
            />
          </span>
          <TicketCheck className={styles.ticket} aria-hidden="true" />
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
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={styles.unlockKey}
        aria-label="Unlock for this entry"
        title="Unlock for this entry"
        aria-describedby={id}
        disabled={disabled || unlocked}
        aria-hidden={unlocked}
        onClick={(event) => {
          const key = event.currentTarget;
          if (key === document.activeElement) {
            nextFocus.current =
              key.form?.querySelector<HTMLButtonElement>(
                "[data-intake-submit]",
              ) ?? null;
          }
          onUnlock();
        }}
      >
        <KeyRound aria-hidden="true" />
      </Button>
    </div>
  );
}
