"use client";

import { useId, useState } from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import amountStyles from "./intake-amount-field.module.css";
import { labelTypography } from "@/components/ui/label";
import formStyles from "./intake-form.module.css";
import { Button } from "@/components/ui/button";
import { doseMg, formatDose } from "@/lib/domain";
import { formatQuantityShortcut } from "../lib/intake-quantity";
import { intakeAmountPage } from "../lib/intake-amount-page";
import styles from "./intake-quantity-shortcuts.module.css";

export function IntakeQuantityShortcuts({
  precision,
  amounts,
  value,
  strengthMg,
  unit,
  units = unit,
  increment,
  resetKey,
  disabled = false,
  onSelect,
}: {
  amounts: number[];
  precision: number;
  value: number | null;
  strengthMg: number;
  unit: string;
  units?: string;
  increment: number;
  resetKey: string;
  disabled?: boolean;
  onSelect: (amount: number) => void;
}) {
  const headingId = useId();
  const pageKey = JSON.stringify([resetKey, amounts, increment, precision]);
  const [position, setPosition] = useState({
    key: pageKey,
    start: 0,
    direction: "right",
  });
  const page = intakeAmountPage(
    amounts,
    increment,
    position.key === pageKey ? position.start : 0,
    precision,
  );
  const move = (start: number | null, direction: "left" | "right") => {
    if (disabled || start === null) return;
    setPosition({ key: pageKey, start, direction });
  };
  return (
    <div className={styles.root} data-intake-quantity-shortcuts>
      <div className={formStyles.amountHeading}>
        <span id={headingId} className={labelTypography}>Dose presets</span>
        <span className={labelTypography}>One-tap amounts</span>
      </div>
      <div className={amountStyles.field} data-intake-presets-field data-disabled={disabled || undefined}>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className={amountStyles.stepButton}
          data-intake-amount-page
          data-dialog-corner="compact"
          aria-label="Show smaller amounts"
          title="Show smaller amounts"
          disabled={disabled || page.previousStart === null}
          onClick={() => move(page.previousStart, "left")}
        >
          <ChevronsLeft className="size-3.5" strokeWidth={2.25} />
        </Button>
        <div
          className={styles.options}
          role="group"
          aria-labelledby={headingId}
          data-direction={position.direction}
        >
          {page.amounts.map((amount) => {
            const label = formatQuantityShortcut(amount);
            const dose =
              strengthMg > 0
                ? formatDose(doseMg({ strengthMg, quantity: amount }))
                : null;
            const description = `${label} ${amount === 1 ? unit : units}${dose ? ` · ${dose} mg` : ""}`;
            return (
              <button
                key={amount}
                type="button"
                className={styles.option}
                aria-label={`Set amount to ${description}`}
                title={description}
                disabled={disabled}
                aria-pressed={!disabled && value === amount}
                onClick={() => onSelect(amount)}
              >
                <span className={styles.dose} data-long={(dose?.length ?? 0) > 4 || undefined}>
                  {dose ?? "—"}{dose !== null && <small>mg</small>}
                </span>
              </button>
            );
          })}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className={amountStyles.stepButton}
          data-intake-amount-page
          data-dialog-corner="compact"
          aria-label="Show larger amounts"
          title="Show larger amounts"
          disabled={disabled || page.nextStart === null}
          onClick={() => move(page.nextStart, "right")}
        >
          <ChevronsRight className="size-3.5" strokeWidth={2.25} />
        </Button>
        <span className="sr-only" role="status" aria-atomic="true">
          {!disabled && page.amounts.length > 0
            ? `Showing amounts from ${formatQuantityShortcut(page.amounts[0])} to ${formatQuantityShortcut(page.amounts[page.amounts.length - 1])} ${units}.`
            : "Choose a medication to browse amounts."}
        </span>
      </div>
    </div>
  );
}
