"use client";

import { IntakeReceiptCard } from "@/features/intakes/form/intake-receipt-card";
import type { IntakeSnapshot } from "@/features/intakes/lib/intake-update-preview";
import { dayKey, doseMg } from "@/lib/domain";
import {
  IntakePreviewSummary,
  IntakePreviewChangeRow,
} from "@/features/intakes/form/intake-preview-summary";
import receiptStyles from "@/features/intakes/form/intake-form.module.css";
import styles from "./notification-intake-receipt.module.css";

export function NotificationIntakeReceipt({
  before,
  after,
  medicationChanged,
}: {
  before?: IntakeSnapshot;
  after: IntakeSnapshot;
  medicationChanged?: boolean;
}) {
  return (
    <div
      className={styles.receipt}
      data-notification-change-preview
      data-intake-receipt={before ? "updated" : "created"}
      data-notification-intake-update={before ? "" : undefined}
    >
      <div className={after.dayTotal ? receiptStyles.receiptBody : undefined}>
        <div className={after.dayTotal ? receiptStyles.preview : undefined}>
          {after.dayTotal && (
            <IntakePreviewSummary
              saved
              medicationName={after.name}
              count={after.dayTotal.count}
              totalMg={after.dayTotal.totalMg}
              trackingDay={dayKey(after.takenAt, after.timeZone)}
              isToday={false}
            />
          )}
          <section
            aria-label={
              before ? "Saved intake after your edit" : "Saved intake"
            }
            data-notification-snapshot="after"
          >
            <IntakeReceiptCard
              before={before}
              after={after}
              medicationChanged={medicationChanged}
            />
          </section>
        </div>
        {after.dayTotal && (
          <IntakePreviewChangeRow
            saved
            priorCount={after.dayTotal.count - 1}
            projectedCount={after.dayTotal.count}
            priorMg={Number(
              (after.dayTotal.totalMg - doseMg(after)).toFixed(8),
            )}
            projectedMg={after.dayTotal.totalMg}
          />
        )}
      </div>
    </div>
  );
}
