"use client";

import { ReceiptLockDeadlines } from "@/features/timing-rules/timing-status";
import { useMemo } from "react";
import { IntakeReviewBody } from "@/features/intakes/form/intake-review-body";
import { IntakeReceiptCard } from "@/features/intakes/form/intake-receipt-card";
import type { IntakeSnapshot } from "@/features/intakes/lib/intake-update-preview";
import { ReceiptComparison } from "@/features/intakes/form/receipt-day-preview";
import { dayKey, doseMg, type Intake } from "@/lib/domain";
import { receiptComparison } from "./lib/receipt-comparison";
import styles from "./notification-intake-receipt.module.css";

export function NotificationIntakeReceipt({
  before,
  after,
  medicationChanged,
  groupReview,
}: {
  before?: IntakeSnapshot;
  after: IntakeSnapshot;
  medicationChanged?: boolean;
  groupReview: boolean;
}) {
  const { dayTotal, review } = after;
  const benzo = useMemo(() => receiptComparison(after), [after]);
  const rows = useMemo(
    () =>
      // The frozen review may also include peers from the same category. A
      // medication-only total must reveal only the entries it actually counts.
      review?.entries
        .filter((item) => review.benzo || groupReview || item.medicationId === "0")
        .map((item, index) => ({
          ...item,
          id: String(index),
          createdAt: item.takenAt,
          note: "",
        })),
    [review, groupReview],
  );
  const deadlines = useMemo(
    () =>
      new Map(
        rows?.flatMap((row) =>
          row.lockedUntil ? [[row.id, row.lockedUntil] as const] : [],
        ),
      ),
    [rows],
  );
  const medications = useMemo(
    () => review?.medications.map((m) => ({ ...m, createdAt: after.takenAt })),
    [review, after.takenAt],
  );
  const entry: Intake = {
    id: "receipt-head",
    medicationId: "0",
    medicationName: after.name,
    medicationForm: after.form,
    strengthMg: after.strengthMg,
    quantity: after.quantity,
    route: after.route,
    takenAt: after.takenAt,
    createdAt: after.takenAt,
    note: "",
  };
  const totals = dayTotal && {
    priorCount: dayTotal.count - 1,
    priorMg: Number((dayTotal.totalMg - doseMg(after)).toFixed(8)),
    projectedCount: dayTotal.count,
    projectedMg: dayTotal.totalMg,
  };
  return (
    <section
      className={styles.receipt}
      data-notification-change-preview
      data-intake-receipt={before ? "updated" : "created"}
      data-notification-snapshot="after"
      data-notification-intake-update={before ? "" : undefined}
      aria-label={before ? "Saved intake after your edit" : "Saved intake"}
    >
      {totals && rows && review && medications ? (
        <ReceiptLockDeadlines.Provider value={deadlines}>
          <IntakeReviewBody
            entry={entry}
            saved={rows}
            medications={medications}
            before={before}
            after={after}
            editing={Boolean(before)}
            confirmed
            benzo={benzo} groupReview={groupReview || !!benzo}
            today={dayKey(new Date(), after.timeZone)}
            priorCount={totals.priorCount}
            priorMg={totals.priorMg}
            count={totals.projectedCount}
            mg={totals.projectedMg}
          />
        </ReceiptLockDeadlines.Provider>
      ) : (
        <>
          {totals && (
            <ReceiptComparison
              confirmed
              editing={Boolean(before)}
              {...totals}
            />
          )}
          <IntakeReceiptCard
            before={before}
            after={after}
            medicationChanged={medicationChanged}
          />
        </>
      )}
    </section>
  );
}
