"use client";

import { SleepCycleImport } from "./sleep-cycle-import";
import { SleepScoreSummary } from "./sleep-score-summary";
import { SleepReadingSections } from "./sleep-reading-sections";
import type { AppThemeHex } from "@/lib/app-theme";
import type { MorningSleepDraft } from "@/lib/morning-sleep";
import styles from "./morning-sleep-fields.module.css";

export function MorningSleepFields({
  day,
  face,
  value,
  onChange,
  disabled,
  id,
}: {
  day: string;
  face: AppThemeHex;
  value: MorningSleepDraft;
  onChange: (next: MorningSleepDraft) => void;
  disabled: boolean;
  id: string;
}) {
  return (
    <div className={styles.fields} data-morning-sleep-fields>
      <SleepCycleImport
        key={day}
        day={day}
        face={face}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      <hr className={styles.importDivider} data-sleep-import-divider />
      <SleepReadingSections {...{ value, onChange, disabled, id }} />
      <hr className={styles.recapDivider} data-sleep-recap-divider />
      <SleepScoreSummary value={value} disabled={disabled} />
    </div>
  );
}
