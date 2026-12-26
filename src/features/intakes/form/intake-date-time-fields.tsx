"use client";

/** Shared date and time controls for new and existing intakes. The parent owns
 * the saved timestamp and pin preference. This module owns native field focus,
 * pin activation and their inline state indicators.
 */

import { useId, type ComponentProps, type ReactNode } from "react";
import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { AnimatedLockButton } from "@/components/buttons/animated-lock-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toLocalInput } from "@/lib/domain";
import formStyles from "./intake-form.module.css";
import styles from "./intake-date-time-fields.module.css";

type IntakeTimingSectionProps = {
  children?: ReactNode;
  headingId: string;
  context: ReactNode;
  value: string;
  onChange: (combined: string) => void;
  onReset: () => void;
  onFix: () => void;
  onEditingChange?: (focused: boolean) => void;
  ruleStatus: ReactNode;
  pinned: boolean;
  timezone: string;
  disabled?: boolean;
};

/** Shared visual status for a medication logging rule or a pinned timestamp. */
export function IntakeFieldLockStatus({ locked }: { locked: boolean }) {
  const Icon = locked ? LockKeyhole : LockKeyholeOpen;
  return (
    <span data-locked={locked} className={styles.labelStatus}>
      <Icon aria-hidden="true" className={styles.indicator} />
      <span>{locked ? "Locked" : "Unlocked"}</span>
    </span>
  );
}

/** A native date or time editor. Enter commits the field without submitting the intake. */
function TimingField({
  id,
  type,
  pinned,
  ...inputProps
}: Omit<
  ComponentProps<typeof Input>,
  "className" | "children" | "onKeyDown"
> & {
  id: string;
  type: "date" | "time";
  pinned: boolean;
}) {
  return (
    <div className={styles.field} data-timing-field={type}>
      <Label htmlFor={id} className={styles.fieldLabel}>
        <span id={`${id}-label`}>
          {type === "date" ? "Date Taken" : "Time Taken"}
        </span>
        <IntakeFieldLockStatus locked={pinned} />
      </Label>
      <Input
        {...inputProps}
        id={id}
        aria-labelledby={`${id}-label`}
        type={type}
        className={`${styles.input} focus:border-ring focus:ring-3 focus:ring-ring/50 dark:enabled:hover:bg-input/50`}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />
    </div>
  );
}

/** Date and time share one pin across intake logs. */
export function IntakeTimingSection({
  children,
  headingId,
  context,
  value,
  onChange,
  onReset,
  onFix,
  onEditingChange,
  ruleStatus,
  pinned,
  timezone,
  disabled = false,
}: IntakeTimingSectionProps) {
  const id = useId();
  const separator = value.indexOf("T");
  const date = separator < 0 ? value : value.slice(0, separator);
  const time = separator < 0 ? "" : value.slice(separator + 1);
  const localNow = toLocalInput(new Date(), timezone);
  const changeInput = (combined: string) => {
    if (!disabled && combined !== value) onChange(combined);
  };
  return (
    <DialogSubsection
      abbreviate={false}
      caption="When Taken"
      contextSeparator="·"
      context={!pinned && <IntakeFieldLockStatus locked={false} />}
      headingId={headingId}
      detail={context}
      beforeHeader={ruleStatus}
      footer={
        <p className={formStyles.sectionNote} id={`${id}-timing-help`}>
          Tap the lock to reuse this time across logs. Tap again to follow the
          current time.
        </p>
      }
    >
      <div
        className={styles.timingBody}
        data-pinned={pinned}
        data-timing-phase={pinned ? "fixed" : "idle"}
      >
        <div className={styles.pinAnchor}>
          <AnimatedLockButton
            data-slot="button"
            unlocked={!pinned}
            className={styles.lockControl}
            aria-label={
              pinned
                ? "Unpin time and use current time"
                : "Pin time for subsequent logs"
            }
            aria-pressed={pinned}
            aria-describedby={`${id}-timing-help`}
            data-intake-time-reset
            data-base-ui-swipe-ignore=""
            disabled={disabled}
            onClick={() => (pinned ? onReset() : onFix())}
          />
        </div>
        <div
          className={styles.fields}
          data-intake-date-time-fields
          data-timing-pinned={pinned}
        >
          <TimingField
            pinned={pinned}
            id={`${id}-date`}
            name="takenAtDate"
            type="date"
            value={date}
            max={localNow.slice(0, 10)}
            onChange={(event) => {
              changeInput(`${event.target.value}T${time}`);
            }}
            onFocus={() => onEditingChange?.(true)}
            onBlur={() => onEditingChange?.(false)}
            disabled={disabled}
            required
            aria-describedby={`${id}-timing-status`}
            data-intake-date
          />
          <TimingField
            pinned={pinned}
            id={`${id}-time`}
            name="takenAtTime"
            type="time"
            value={time}
            max={
              date === localNow.slice(0, 10) ? localNow.slice(11) : undefined
            }
            step={60}
            onChange={(event) => {
              changeInput(`${date}T${event.target.value}`);
            }}
            onFocus={() => onEditingChange?.(true)}
            onBlur={() => onEditingChange?.(false)}
            disabled={disabled}
            required
            aria-describedby={`${id}-timing-status`}
            data-intake-clock
          />
        </div>
        <span
          className="sr-only"
          role="status"
          aria-atomic="true"
          id={`${id}-timing-status`}
        >
          {pinned ? "Time pinned." : "Time unpinned."}
        </span>
        {children}
      </div>
    </DialogSubsection>
  );
}
