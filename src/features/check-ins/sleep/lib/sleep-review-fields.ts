import {
  MORNING_SLEEP_RATING_FIELDS,
  type MorningSleepDraft,
} from "./morning-sleep";
import { reportLabels } from "./sleep-cycle-report";
import type { FieldOrigin } from "./sleep-report-calculations";

type Field = Exclude<keyof MorningSleepDraft, "importOrigins">;
export type ReviewOrigin = FieldOrigin | "waiting";
const totalFields = ["sleepHours", "extraSleepHours"] as const;
// Count visible readings, rather than both halves of a duration or legacy hidden fields.
const readings: Field[] = [
  ...(Object.keys(reportLabels) as (keyof typeof reportLabels)[]),
  "fellAsleep",
  "outOfBed",
  ...totalFields,
  ...MORNING_SLEEP_RATING_FIELDS,
];

export function sleepReviewOrigin(
  draft: MorningSleepDraft,
  key: Field,
  reviewing = false,
): ReviewOrigin | undefined {
  const origin = draft.importOrigins?.[key];
  if (!reviewing && !draft.importOrigins) return;
  const empty =
    draft[key] === null || draft[key] === undefined || draft[key] === "";
  const total = key === "sleepHours" || key === "extraSleepHours";
  if (total && empty) return "waiting";
  if (empty && origin === "entered") return "missing";
  // Older reviews have no provenance. A populated editable control could have been typed.
  return origin ?? (empty ? "missing" : total ? "calculated" : undefined);
}

export function sleepReviewCounts(draft: MorningSleepDraft) {
  const counts = {
    total: readings.length,
    filled: 0,
    derived: 0,
    manual: 0,
    entered: 0,
    kept: 0,
    waiting: 0,
  };
  for (const key of readings) {
    const origin = sleepReviewOrigin(draft, key, true);
    if (origin === "read") counts.filled++;
    else if (origin === "calculated" || origin === "partial") counts.derived++;
    else if (origin === "personal" || origin === "missing") counts.manual++;
    else if (origin === "waiting") counts.waiting++;
    else if (origin === "entered") counts.entered++;
    else counts.kept++; // Populated fields in legacy drafts have no provenance.
  }
  return {
    ...counts,
    readPercent: Math.round(100 * counts.filled / counts.total),
    withInferencePercent: Math.round(100 * (counts.filled + counts.derived) / counts.total),
  };
}
