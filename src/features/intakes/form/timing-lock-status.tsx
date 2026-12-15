import { LockKeyhole, LockKeyholeOpen, Minus } from "lucide-react";
import type { AppData } from "@/lib/domain";
import type { MedicationType } from "@/features/medications/lib/medication-types";
import { activeSelectionLock, snapshotTimingIndex } from "@/features/timing-rules/calculation/selection-locks";
import { elapsedLabel } from "@/features/timing-rules/current-lock";
import { ruleLabel } from "@/features/timing-rules/timing-rules";
import { useRuleClock } from "@/features/timing-rules/use-rule-clock";
import styles from "./intake-date-time-fields.module.css";

/** Show the longest saved lock at the current instant, independently of the draft time or pin. */
export function TimingLockStatus({
  data,
  medicationId,
  form,
  now,
}: {
  data: AppData;
  medicationId: string;
  form?: MedicationType;
  now: number;
}) {
  const rules = snapshotTimingIndex(data).forMedication(medicationId, form);
  const end = rules.reduce(
    (end, { entries }) => Math.max(end, entries.at(-1)?.clears ?? 0),
    0,
  );
  const clock = useRuleClock(end, now);
  const active = activeSelectionLock(rules, clock);
  return (
    <div className={styles.ruleStatus} data-active={!!active}>
      {active ? (
        <>
          <LockKeyhole aria-hidden />
          {ruleLabel(active.rule, data.medications)}
          <Minus aria-hidden />
          {elapsedLabel(Math.ceil((active.deadline - clock) / 1000) * 1000)}
        </>
      ) : (
        <>
          <LockKeyholeOpen aria-hidden />
          Unlocked
        </>
      )}
    </div>
  );
}
