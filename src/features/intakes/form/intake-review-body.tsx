import { dayKey, doseMg, type Intake, type Medication } from "@/lib/domain";
import type { IntakeSnapshot } from "../lib/intake-update-preview";
import { IntakeReceiptCard } from "./intake-receipt-card";
import {
  ReceiptComparison,
  ReceiptHistory,
  ReceiptTotal,
} from "./receipt-day-preview";
import styles from "./receipt-day-preview.module.css";

/** One reading order for the proposed edit and its confirmed, replayable receipt. */
export function IntakeReviewBody({
  entry,
  saved,
  medications,
  before,
  after,
  priorCount,
  priorMg,
  count,
  mg,
  editing,
  confirmed = false,
  groupReview = false,
  today,
}: {
  entry: Intake;
  saved: Intake[];
  medications: Medication[];
  before?: IntakeSnapshot;
  after: IntakeSnapshot;
  priorCount: number;
  priorMg: number;
  count: number;
  mg: number;
  editing: boolean;
  confirmed?: boolean;
  groupReview?: boolean;
  today?: string;
}) {
  const scopedPriorMg = groupReview
    ? saved.reduce((sum, item) => sum + doseMg(item), 0)
    : priorMg;
  const scopedCount = groupReview ? saved.length + 1 : count;
  const scopedMg = groupReview ? scopedPriorMg + doseMg(entry) : mg;
  return (
    <div
      className={styles.review}
      data-intake-review-body
      data-confirmed={confirmed || undefined}
    >
      <ReceiptComparison
        confirmed={confirmed}
        editing={editing}
        priorCount={groupReview ? saved.length : priorCount}
        priorMg={scopedPriorMg}
        projectedCount={scopedCount}
        projectedMg={scopedMg}
      />
      <ReceiptHistory
        confirmed={confirmed}
        draft={entry}
        saved={saved}
        medications={medications}
        day={dayKey(entry.takenAt, after.timeZone)}
        timeZone={after.timeZone}
        today={today}
      >
        <IntakeReceiptCard
          before={before}
          after={after}
          showcase={confirmed ? "saved" : true}
        />
      </ReceiptHistory>
      <ReceiptTotal
        saved={saved}
        medicationId={groupReview ? undefined : entry.medicationId}
        quantity={entry.quantity}
        strength={entry.strengthMg}
        mg={scopedMg}
        count={scopedCount}
      />
    </div>
  );
}
