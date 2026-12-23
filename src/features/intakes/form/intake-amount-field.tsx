"use client";

import { useRef, useState, type CSSProperties } from "react";
import { MedicationGlyph } from "@/features/medications/medication-icon";
import { getMedicationColor } from "@/features/medications/lib/medication-appearance";
import type { MedicationType } from "@/features/medications/lib/medication-types";
import { ActionIcon } from "@/components/icons/action-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDose } from "@/lib/domain";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import {
  MAX_INTAKE_QUANTITY,
  limitIntakeQuantityInput,
  parseIntakeQuantity,
} from "../lib/intake-quantity";
import { intakePrecision } from "@/features/medications/lib/intake-precision";
import styles from "./intake-amount-field.module.css";

const doseFormat = new Intl.NumberFormat("en", {
  maximumFractionDigits: 2,
  useGrouping: false,
});

/** One quantity editor; its dose is calculated, never interpreted as the quantity. */
export function IntakeAmountField({
  value,
  precision,
  onChange,
  onStep,
  increment,
  unit,
  medicationColor,
  form,
  medicationIcon,
  medicationIconRotation = 0,
  strengthMg,
  calculatedDose,
  originalQuantityPreserved = false,
  disabled = false,
  empty = false,
  invalid = false,
}: {
  value: string;
  precision?: number;
  onChange: (value: string) => void;
  onStep: (delta: number) => void;
  increment: number;
  unit: string;
  medicationColor?: string;
  form: MedicationType;
  medicationIcon?: string;
  medicationIconRotation?: number;
  strengthMg: number;
  calculatedDose: number | null;
  originalQuantityPreserved?: boolean;
  disabled?: boolean;
  empty?: boolean;
  invalid?: boolean;
}) {
  const [composition, setComposition] = useState<string | null>(null);
  const composing = useRef(false);
  const parsed = parseIntakeQuantity(value);
  const shown = composition ?? value;
  const places = intakePrecision(precision);
  const minimum = 1 / 10 ** places;
  const commit = (raw: string) => {
    const limited = limitIntakeQuantityInput(raw, places);
    if (limited !== null) onChange(precision === undefined ? limited : raw.trim());
  };
  const dose =
    calculatedDose !== null && Number.isFinite(calculatedDose)
      ? precision !== undefined
        ? (calculatedDose > 0 && calculatedDose < 1e-8 ? "<0.00000001" : formatDose(calculatedDose))
        : calculatedDose > 0 && calculatedDose < 0.01
        ? "<0.01"
        : doseFormat.format(calculatedDose)
      : "—";
  const doseRounded =
    precision === undefined &&
    calculatedDose !== null &&
    Number.isFinite(calculatedDose) &&
    calculatedDose >= 0.01 &&
    Number(dose) !== calculatedDose;
  const legacyDescription =
    "Quantity is shown rounded. The original saved amount is kept until you edit the quantity or change the medication.";

  return (
    <div
      className={styles.field}
      data-intake-amount-field
      data-invalid={invalid || undefined}
      data-disabled={disabled || undefined}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className={styles.stepButton}
        data-dialog-corner="compact"
        data-intake-amount-step="decrease"
        aria-label="Decrease amount"
        aria-describedby="intake-amount-step-hint"
        disabled={
          disabled ||
          composition !== null ||
          parsed === null ||
          parsed <= increment
        }
        onClick={() => onStep(-increment)}
      >
        <ActionIcon name="subtract" weight="bold" className="size-3.5" />
      </Button>
      <label className={styles.center} htmlFor="intake-quantity">
        <span className={styles.quantityGroup}>
          {originalQuantityPreserved && (
            <span
              className={styles.approximate}
              title={legacyDescription}
              aria-hidden="true"
              data-intake-amount-approximate
            >
              ≈
            </span>
          )}
          <Input
            id="intake-quantity"
            value={shown}
            onChange={(event) => {
              const nativeComposing =
                "isComposing" in event.nativeEvent &&
                event.nativeEvent.isComposing === true;
              if (composing.current || nativeComposing)
                setComposition(event.target.value);
              else commit(event.target.value);
            }}
            onCompositionStart={() => {
              composing.current = true;
              setComposition(value);
            }}
            onCompositionEnd={(event) => {
              composing.current = false;
              setComposition(null);
              commit(event.currentTarget.value);
            }}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            maxLength={256}
            role="spinbutton"
            aria-labelledby="intake-quantity-label"
            aria-describedby={
              empty
                ? undefined
                : `intake-amount-calculation intake-amount-dose${originalQuantityPreserved ? " intake-amount-original" : ""}`
            }
            aria-valuemin={
              originalQuantityPreserved && parsed === 0
                ? 0
                : Math.min(
                    parsed || minimum,
                                    )
            }
            aria-valuemax={MAX_INTAKE_QUANTITY}
            aria-valuenow={parsed ?? undefined}
            aria-valuetext={`${originalQuantityPreserved ? "Approximately " : ""}${shown} ${unit}`}
            aria-invalid={invalid || undefined}
            disabled={disabled}
            required
            className={styles.valueInput}
            style={
              {
                width: `calc(${Math.max(1, Math.min(shown.length, 8))}ch + 2px)`,
              } as CSSProperties
            }
            onKeyDown={(event) => {
              if (
                !composing.current &&
                !event.nativeEvent.isComposing &&
                parsed !== null &&
                (event.key === "ArrowUp" || event.key === "ArrowDown")
              ) {
                event.preventDefault();
                if (event.key === "ArrowUp") onStep(increment);
                else if (parsed > increment) onStep(-increment);
              }
            }}
          />
          {!empty && medicationIcon && (
            <span
              aria-hidden="true"
              style={{
                color: getMedicationColor(medicationColor).hex,
                rotate: `${medicationIconRotation}deg`,
              }}
            >
              <MedicationGlyph icon={medicationIcon} className="size-3.5" />
            </span>
          )}
        </span>
        {!empty && (
          <span className={styles.doseGroup}>
            <span
              id="intake-amount-calculation"
              className={styles.calculation}
              title={`Strength per ${getMedicationType(form).unit}: ${formatDose(strengthMg)} mg`}
              aria-label={`Multiplied by ${formatDose(strengthMg)} milligrams per ${getMedicationType(form).unit}`}
            >
              <span aria-hidden="true">×</span>{" "}
              <strong>{formatDose(strengthMg)}</strong> <span>mg</span>
            </span>
            <span className={styles.separator} aria-hidden="true">
              ·
            </span>
            <span
              id="intake-amount-dose"
              className={styles.dose}
              title={`Calculated dose: ${doseRounded ? "approximately " : ""}${dose} mg`}
              data-intake-amount-dose
              aria-label={`Calculated dose: ${doseRounded ? "approximately " : ""}${dose === "—" ? "not available" : `${dose} milligrams`}`}
            >
              <strong>{doseRounded ? `≈${dose}` : dose}</strong>{" "}
              <span>mg</span>
            </span>
          </span>
        )}
        {originalQuantityPreserved && (
          <span id="intake-amount-original" className="sr-only">
            {legacyDescription}
          </span>
        )}
      </label>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className={styles.stepButton}
        data-dialog-corner="compact"
        data-intake-amount-step="increase"
        aria-label="Increase amount"
        aria-describedby="intake-amount-step-hint"
        disabled={
          disabled ||
          composition !== null ||
          parsed === null ||
          parsed >= MAX_INTAKE_QUANTITY
        }
        onClick={() => onStep(increment)}
      >
        <ActionIcon name="add" weight="bold" className="size-3.5" />
      </Button>
    </div>
  );
}
