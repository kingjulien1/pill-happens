import {
  displayRange,
  type BenzoReceipt,
} from "@/features/comparisons/comparison";
import { references, routeCountingNote } from "@/features/comparisons/references";
import comparisonStyles from "@/features/comparisons/comparison.module.css";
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
  benzo,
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
  benzo?: BenzoReceipt;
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
      {benzo ? (
        <div className={comparisonStyles.entry}>
          <span>Other entries this tracking day</span>
          <strong>
            {benzo.count === 1
              ? "No other entries"
              : benzo.prior.missing === benzo.count - 1
                ? "No journal estimate for these entries"
                : "≈ " + displayRange(benzo.prior) + " " + references.benzodiazepine.unit}
            {benzo.prior.missing > 0 &&
              benzo.prior.missing < benzo.count - 1 &&
              " · partial"}
          </strong>
          {benzo.exclusions && benzo.exclusions.length > 0 && (
            <details className={comparisonStyles.exclusions}>
              <summary>
                Why {benzo.exclusions.length} other{" "}
                {benzo.exclusions.length === 1 ? "entry was" : "entries were"}{" "}
                excluded
              </summary>
              <ul>
                {benzo.exclusions.map(
                  ({ name, takenAt, mg, reason }, index) => (
                    <li key={index}>
                      <b>
                        {name} · {formatDose(mg)} mg ·{" "}
                        {new Date(takenAt).toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: after.timeZone,
                        })}
                      </b>{" "}
                      {reason}
                    </li>
                  ),
                )}
              </ul>
            </details>
          )}
        </div>
      ) : (
        <ReceiptComparison
          confirmed={confirmed}
          editing={editing}
          priorCount={groupReview ? saved.length : priorCount}
          priorMg={scopedPriorMg}
          projectedCount={scopedCount}
          projectedMg={scopedMg}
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
      {benzo ? (
        <div className={comparisonStyles.entry}>
          <span>
            {benzo.total.missing
              ? "Comparable subtotal"
              : "Tracking-day estimate"}{" "}
            · {benzo.count - benzo.total.missing}/{benzo.count} entries
          </span>
          <strong>
            {benzo.count === benzo.total.missing
              ? "No comparable entries"
              : "≈ " + displayRange(benzo.total) + " " + references.benzodiazepine.unit}
          </strong>
          {(entry.route === "nasal" || saved.some(item => item.route === "nasal")) && (
            <small>{routeCountingNote}</small>
          )}
          {confirmed && benzo.currentReason && (
            <span>This entry · {benzo.currentReason}</span>
          )}
        </div>
      ) : (
        <ReceiptTotal
          saved={saved}
          medicationId={groupReview ? undefined : entry.medicationId}
          quantity={entry.quantity}
          strength={entry.strengthMg}
          mg={scopedMg}
          count={scopedCount}
        />
      )}
    </div>
  );
}
