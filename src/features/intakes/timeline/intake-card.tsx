"use client";

import { ReceiptDayOverlay } from "../form/receipt-day-overlay";
import { IntakeBorderTabs } from "./intake-border-tabs";
import Link from "next/link";
import { useId, type HTMLAttributes } from "react";
import { usePathname } from "next/navigation";
import { IntakeCardShine } from "./intake-card-shine";
import { MedicationCard } from "@/features/medications/cards/medication-card";
import { MedicationCardDose } from "@/features/medications/cards/medication-card-dose";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "@/features/medications/lib/medication-categories";
import {
  doseMg,
  formatDose,
  toLocalInput,
  type Intake,
  type Medication,
} from "@/lib/domain";
import {
  getMedicationType,
  isMeteredMedicationType,
  MEDICATION_TYPE_VALUES,
} from "@/features/medications/lib/medication-types";
import menuStyles from "./intake-card-menu.module.css";
import styles from "./intake-card.module.css";
import type { IntakeReceiptField } from "../lib/intake-receipt-changes";
import { cn } from "@/lib/utils";

export type IntakeDetailDecoration = HTMLAttributes<HTMLElement> & {
  "data-intake-change"?: IntakeReceiptField;
};
import {
  IntakeTimingBadge,
  useIntakeLockDeadline,
} from "@/features/timing-rules/timing-status";

/** An actual intake adds time, recorded amounts and its rare shine to the shared card. */
export function IntakeCard({
  entry,
  medication,
  day,
  timeZone,
  onEdit,
  showcase = false,
  snapshot,
  decorate,
  disabled = false,
  shineEligible = true,
  showBorderLabels = true,
  actionLabel,
  controls,
  expanded,
}: {
  entry: Pick<Intake, "medicationName" | "medicationForm" | "route" | "takenAt" | "strengthMg" | "quantity"> & { id?: string };
  medication?: Omit<Medication, "createdAt" | "id"> & { id?: string };
  day: string;
  timeZone: string;
  onEdit?: () => void;
  showcase?: boolean;
  snapshot?: "draft" | "saved";
  decorate?: (field: IntakeReceiptField) => IntakeDetailDecoration | undefined;
  disabled?: boolean;
  shineEligible?: boolean;
  showBorderLabels?: boolean;
  actionLabel?: string;
  controls?: string;
  expanded?: boolean;
}) {
  const pathname = usePathname();
  const interval = useIntakeLockDeadline(entry.id ?? "");
  const intervalId = useId();
  const linkedMedicationId = !showcase && pathname === "/" ? medication?.id : undefined;
  const type = entry.medicationForm ?? medication?.form;
  const hasType = type !== undefined && MEDICATION_TYPE_VALUES.includes(type);
  const units = getMedicationType(type) ?? getMedicationType();
  const typeLabel = hasType ? units.label : "Medicine";
  const localTime = toLocalInput(entry.takenAt, timeZone);
  const time = localTime.slice(11);
  const nextMorning = localTime.slice(0, 10) !== day;
  const classes = getMedicationCategories(medication);
  const ingredient = medication?.activeIngredient?.trim();
  const totalMg = formatDose(doseMg(entry));
  const calculation = `${formatDose(entry.quantity)}${
    isMeteredMedicationType(type)
      ? ` ${entry.quantity === 1 ? units.unit : units.units}`
      : ""
  } × ${formatDose(entry.strengthMg)} mg`;

  const timeDecoration = decorate?.("time");
  return (
    <MedicationCard
      medication={medication}
      detailDecoration={decorate}
      data-notification-record={snapshot ? "intake" : undefined}
      data-notification-snapshot-card={snapshot ? "" : undefined}
      name={entry.medicationName}
      form={type}
      formPresentation="icon"
      intakeRoute={entry.route}
      ingredient={ingredient}
      quantity={entry.quantity}
      showArtworkQuantity={false}
      readOnly={showcase && !onEdit}
      onClick={onEdit}
      disabled={disabled}
      aria-label={
        actionLabel ?? (showcase ? undefined :
        `Edit ${entry.medicationName}${classes.map((kind) => `, ${getMedicationCategory(kind).label.toLowerCase()}`).join("")}, ${hasType ? typeLabel : "medication type not set"}, ${ingredient ? `active ingredient ${ingredient}` : "active ingredient not set"}, ${calculation}, ${totalMg} milligrams total, ${time}${nextMorning ? ", next morning" : ""}`)
      }
      aria-controls={controls}
      aria-expanded={expanded}
      data-intake-card={showcase ? "" : entry.id}
      data-showcase-entry={showcase ? entry.id : undefined}
      aria-describedby={showBorderLabels && interval ? intervalId : undefined}
      data-intake-card-action={onEdit ? true : undefined}
      data-shine-eligible={shineEligible}
      decoration={
        <>
          {showcase && <ReceiptDayOverlay takenAt={entry.takenAt} timeZone={timeZone} />}
          {snapshot === "draft" && <span aria-hidden className={styles.draftWash} />}
          {showBorderLabels && (
            <IntakeBorderTabs draft={snapshot === "draft"} quantity={entry.quantity}>
              {interval && <IntakeTimingBadge id={intervalId} clears={interval} />}
            </IntakeBorderTabs>
          )}
          {entry.id && <IntakeCardShine seed={entry.id} eligible={shineEligible} />}
          <span aria-hidden="true" className={menuStyles.frost} data-receipt-stack-wash={showcase || undefined} />
        </>
      }
      artworkControls={
        linkedMedicationId && medication ? (
          <Link
            href={`/medications/${encodeURIComponent(linkedMedicationId)}`}
            prefetch={false}
            className={styles.medicationLink}
            aria-label={
              expanded === false
                ? `Reveal grouped intakes before viewing ${medication.name} medication`
                : `View ${medication.name} medication`
            }
            aria-controls={expanded === false ? controls : undefined}
            aria-expanded={expanded === false ? false : undefined}
            aria-disabled={disabled || undefined}
            tabIndex={disabled ? -1 : undefined}
            data-intake-medication-link
            onClick={(event) => {
              if (disabled) {
                event.preventDefault();
                return;
              }
              // The first ordinary activation still reveals a folded group.
              // Modified links retain their native new-tab/window behavior.
              if (
                expanded === false &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey
              ) {
                event.preventDefault();
                onEdit?.();
              }
            }}
          />
        ) : undefined
      }
      leading={
        <time
          {...timeDecoration}
          className={cn("intake-card-time", timeDecoration?.className)}
          dateTime={entry.takenAt}
          title={`${time}${nextMorning ? " · next morning" : ""}`}
          data-intake-time
        >
          {time}
          {nextMorning && <span className="sr-only">, next morning</span>}
        </time>
      }
      trailing={
        <MedicationCardDose
          quantity={entry.quantity}
          strengthMg={entry.strengthMg}
          form={type}
          decoration={decorate?.("amount")}
        />
      }
    />
  );
}
