import {
  dayKey,
  doseMg,
  formatDose,
  type Intake,
  type Medication,
} from "@/lib/domain";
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
  groupReview?: boolean;
  today?: string;
  hintId?: string;
}) {
  const byMedication = new Map<string, { name: string; mg: number }>();
  if (groupReview) {
    for (const item of [entry, ...saved]) {
      const current = byMedication.get(item.medicationId);
      byMedication.set(item.medicationId, {
        name: current?.name ?? item.medicationName,
        mg: (current?.mg ?? 0) + doseMg(item),
      });
    }
  }
  return (
    <div
      className={styles.review}
      data-intake-review-body
      data-confirmed={confirmed || undefined}
    >
      {groupReview ? (
        <p className={styles.groupCount}>
          {confirmed ? (
            <strong>{saved.length + 1} saved {saved.length ? "intakes" : "intake"}</strong>
          ) : (
            <>
              {saved.length} {editing ? "other saved" : "saved"} ·{" "}
              <strong>{saved.length + 1} with this {editing ? "edit" : "draft"}</strong>
            </>
          )}
        </p>
      ) : (
        <ReceiptComparison
          confirmed={confirmed}
          editing={editing}
          priorCount={priorCount}
          priorMg={priorMg}
          projectedCount={count}
          projectedMg={mg}
        />
      )}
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
      {groupReview ? (
        <dl className={styles.groupTotals} aria-label="Totals by medication">
          {[...byMedication].map(([id, value]) => (
            <div key={id}>
              <dt>{value.name}</dt>
              <dd>{formatDose(value.mg)} mg</dd>
            </div>
          ))}
        </dl>
      ) : (
        <ReceiptTotal
          saved={saved}
          medicationId={entry.medicationId}
          quantity={entry.quantity}
          strength={entry.strengthMg}
          mg={mg}
          count={count}
          hintId={hintId}
          editing={editing}
          confirmed={confirmed}
        />
      )}
    </div>
  );
}
