import type { IntakeReceiptField } from "@/features/intakes/lib/intake-receipt-changes";
import {
  IntakeCard,
  type IntakeDetailDecoration,
} from "@/features/intakes/timeline/intake-card";
export type { IntakeDetailDecoration } from "@/features/intakes/timeline/intake-card";
import { MedicationCard } from "@/features/medications/cards/medication-card";
import { MedicationCardDose } from "@/features/medications/cards/medication-card-dose";
import { dayKey } from "@/lib/domain";
import type { NotificationPreviewRecord } from "./lib/notification-change-preview";
import styles from "./notification-change-preview.module.css";
/** Exact shared card geometry, using only the confirmed saved snapshot. */
export function MedicationPreview({
  record,
  decorate,
  showcase = false,
}: {
  record: Extract<NotificationPreviewRecord, { kind: "intake" | "medication" }>;
  showcase?: boolean | "saved";
  decorate?: (field: IntakeReceiptField) => IntakeDetailDecoration | undefined;
}) {
  if (record.kind === "intake")
    return (
      <IntakeCard
        showcase
        snapshot={showcase === true ? "draft" : "saved"}
        decorate={decorate}
        entry={{
          medicationName: record.name,
          medicationForm: record.form,
          route: record.route,
          takenAt: record.takenAt,
          strengthMg: record.strengthMg,
          quantity: record.quantity,
        }}
        medication={record.medication}
        day={dayKey(record.takenAt, record.timeZone)}
        timeZone={record.timeZone}
      />
    );
  const m = record.medication;
  return (
    <MedicationCard
      readOnly
      medication={m}
      name={m.name}
      form={m.form}
      ingredient={m.activeIngredient}
      quantity={m.defaultQuantity}
      formPresentation="text"
      className={styles.medication}
      detailDecoration={decorate}
      data-notification-record="medication"
      data-notification-snapshot-card
      data-medication-library-card=""
      data-medication-archived={m.archived || undefined}
      trailing={
        <MedicationCardDose
          quantity={m.defaultQuantity}
          strengthMg={m.strengthMg}
          form={m.form}
          source="default"
          decoration={decorate?.("amount")}
        />
      }
    />
  );
}
