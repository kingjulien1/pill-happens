import { KeyRound, LockKeyhole, LockKeyholeOpen } from "lucide-react";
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
import styles from "./timing-status.module.css";
import motion from "./lock-release.module.css";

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
  const lockIcon = useRef<SVGSVGElement>(null);
  const release = useRef<HTMLSpanElement>(null);
  const launch = useRef<DOMRect | null>(null);
  useLayoutEffect(() => {
    const anchor = release.current;
    const start = launch.current;
    if (!unlocked || !anchor || !start) return;
    // The new tooltip copy can rewrap. Start from the lock's pre-click position.
    const center = anchor.getBoundingClientRect();
    anchor.style.setProperty("--from-x", `${start.left - center.left}px`);
    anchor.style.setProperty("--from-y", `${start.top - center.top}px`);
  }, [unlocked]);

  function unlock() {
    if (unlocked || disabled) return;
    launch.current = lockIcon.current?.getBoundingClientRect() ?? null;
    onUnlock();
  }

  const Lock = unlocked ? LockKeyholeOpen : LockKeyhole;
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
  const action = unlocked ? "Unlocked for this entry" : "Unlock for this entry";
  return (
    <div className={styles.hint} data-intake-lock-hint data-unlocked={unlocked}>
      <Lock
        ref={lockIcon}
        className={`${styles.lockIcon} ${unlocked ? motion.open : ""}`}
        aria-hidden="true"
      />
      {unlocked && (
        <span ref={release} aria-hidden="true" className={motion.release}>
          <span className={motion.flight}>
            <svg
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
          </span>
        </span>
      )}
      <span
        role="tooltip"
        id={id}
        aria-live="polite"
        aria-atomic="true"
        className={styles.hintCopy}
      >
        {unlocked ? (
          <>
            The {interval} logging interval for {subject} is unlocked for this
            entry.
          </>
        ) : beforeNext ? (
          <>
            Time Taken is too close to the next {subject} entry. Leave{" "}
            {interval} between logs. Unlock once.
          </>
        ) : (
          <>
            Time Taken falls inside the {interval} logging interval for{" "}
            {subject}. Unlock once.
          </>
        )}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={styles.unlockKey}
        aria-label={action}
        title={action}
        aria-describedby={id}
        disabled={disabled}
        aria-disabled={unlocked || undefined}
        onClick={unlock}
      >
        <KeyRound aria-hidden="true" />
      </Button>
    </div>
  );
}
