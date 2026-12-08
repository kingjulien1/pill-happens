import { KeyRound, LockKeyhole, LockKeyholeOpen } from "lucide-react";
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
      <Lock className={styles.lockIcon} aria-hidden="true" />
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
        onClick={onUnlock}
      >
        <KeyRound aria-hidden="true" />
      </Button>
    </div>
  );
}
