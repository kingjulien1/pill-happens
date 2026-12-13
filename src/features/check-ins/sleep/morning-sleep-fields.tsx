"use client";

import { SleepCycleImport } from "./sleep-cycle-import";
import { SleepScoreSummary } from "./sleep-score-summary";
import { SleepReadingSections } from "./sleep-reading-sections";
import { withSleepStageTotals, type MorningSleepDraft } from "./lib/morning-sleep";
import styles from "./morning-sleep-fields.module.css";

export function MorningSleepFields({
  day,
  value: storedValue,
  onChange,
  disabled,
  id,
}: {
  day: string;
  value: MorningSleepDraft;
  onChange: (next: MorningSleepDraft) => void;
  disabled: boolean;
  id: string;
}) {
  const value = withSleepStageTotals(storedValue);
  return (
    <div className={styles.fields} data-morning-sleep-fields>
      <SleepReadingSections
        {...{ value, onChange, disabled, id }}
        reportTools={
          <SleepCycleImport
            key={day}
            day={day}
            value={value}
            onChange={onChange}
            disabled={disabled}
          />
        }
      />
      <hr className={styles.recapDivider} data-sleep-recap-divider />
      <SleepScoreSummary value={value} disabled={disabled} />
    </div>
  );
}
