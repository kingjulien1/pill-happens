import { dayKey, type Intake, type Medication } from "@/lib/domain";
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
  shared,
  today,
  hintId,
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
  shared: boolean;
  today?: string;
  hintId?: string;
}) {
  return (
    <div
      className={styles.review}
      data-intake-review-body
      data-receipt-paper
      data-confirmed={confirmed || undefined}
    >
      <ReceiptComparison
        editing={editing}
        priorCount={priorCount}
        priorMg={priorMg}
        projectedCount={count}
        projectedMg={mg}
      />
      <ReceiptHistory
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
        medicationId={entry.medicationId}
        quantity={entry.quantity}
        strength={entry.strengthMg}
        mg={mg}
        count={count}
        name={after.name}
        hintId={hintId}
        shared={shared}
        editing={editing}
        confirmed={confirmed}
      />
    </div>
  );
}
