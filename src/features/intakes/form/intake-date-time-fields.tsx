"use client";

/** Shared date and time controls for new and existing intakes. The parent owns
 * the saved timestamp and pin preference. This module owns native field focus,
 * pin gestures and their inline state indicators.
 */

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useHoldPress } from "@/hooks/use-hold-press";
import { timeLockCaption } from "./time-lock-countdown";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toLocalInput } from "@/lib/domain";
import hintStyles from "@/features/timing-rules/lock-hint.module.css";
import styles from "./intake-date-time-fields.module.css";

const TIME_LOCK_PRESS = { delay: 300, duration: 2333 };
const TIME_LOCK_PULL_DISTANCE = 64;

type Phase = "idle" | "resetting" | "refreshing";
type IntakeTimingSectionProps = {
  headingId: string;
  context: ReactNode;
  value: string;
  onChange: (combined: string) => void;
  onReset: () => void;
  onFix: () => void;
  onEditingChange?: (focused: boolean) => void;
  onResettingChange?: (resetting: boolean) => void;
  pinned: boolean;
  timezone: string;
  disabled?: boolean;
};

const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

const resetDuration = 280;
const lockStatus = {
  idle: "Unlocked",
  fixed: "Locked",
  resetting: "Unlocking…",
  refreshing: "Refreshing…",
} as const;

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

/** Both fields share one pin. Its inline glyph follows the hold or pull gesture. */
function TimePinControl({
  buttonRef,
  hold,
  state,
  pinned,
  disabled,
  describedBy,
}: {
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  hold: ReturnType<typeof useHoldPress>;
  state: string;
  pinned: boolean;
  disabled: boolean;
  describedBy: string;
}) {
  return (
    <div className={styles.pinAnchor}>
      <Button
        ref={buttonRef}
        type="button"
        variant="outline"
        size="icon"
        className={`${styles.lockControl} ${styles.resetButton}`}
        aria-label="Time Lock"
        {...hold.handlers}
        disabled={disabled}
        aria-pressed={pinned}
        aria-describedby={describedBy}
        data-intake-time-reset
        data-base-ui-swipe-ignore=""
        data-state={state}
        data-feedback={hold.feedback ?? undefined}
      >
        <svg className={styles.pinIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path className={styles.shackle} d="M7 11V7a5 5 0 0 1 10 0v4" />
          <rect x="3" y="10" width="18" height="12" rx="2" />
          <circle cx="12" cy="16" r="1" />
        </svg>
      </Button>
    </div>
  );
}

/** Date and time share one pin across intake logs. */
export function IntakeTimingSection({
  headingId,
  context,
  value,
  onChange,
  onReset,
  onFix,
  onEditingChange,
  onResettingChange,
  pinned,
  timezone,
  disabled = false,
}: IntakeTimingSectionProps) {
  const id = useId();
  const separator = value.indexOf("T");
  const date = separator < 0 ? value : value.slice(0, separator);
  const time = separator < 0 ? "" : value.slice(separator + 1);
  const localNow = toLocalInput(new Date(), timezone);
  const [phase, setPhase] = useState<Phase>("idle");
  const button = useRef<HTMLButtonElement>(null);
  const resetting = useRef(false);
  const callbacks = useRef({ onReset, onResettingChange });
  useEffect(() => {
    callbacks.current = { onReset, onResettingChange };
  }, [onReset, onResettingChange]);

  const finishReset = useCallback(() => {
    if (!resetting.current) return;
    resetting.current = false;
    callbacks.current.onReset();
    callbacks.current.onResettingChange?.(false);
  }, []);
  useEffect(() => {
    const leave = () => {
      if (!resetting.current) return;
      finishReset();
      setPhase("idle");
    };
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      finishReset();
    };
  }, [finishReset]);
  const locked = disabled || phase === "resetting" || phase === "refreshing";

  const changeInput = (combined: string) => {
    if (!locked && combined !== value) onChange(combined);
  };
  const resetTiming = () => {
    if (locked || resetting.current) return;
    resetting.current = true;
    onResettingChange?.(true);
    if (reducedMotion()) {
      finishReset();
      setPhase("idle");
    } else setPhase(pinned ? "resetting" : "refreshing");
  };
  const fixTiming = () => {
    if (locked || resetting.current) return;
    onFix();
    setPhase("idle");
  };
  const hold = useHoldPress(locked, resetTiming, fixTiming, {
    ...TIME_LOCK_PRESS,
    radialPull: {
      distance: TIME_LOCK_PULL_DISTANCE,
      onProgress(x, y) {
        const anchor = button.current?.parentElement;
        if (!anchor) return;
        anchor.toggleAttribute("data-pulling", Boolean(x || y));
        anchor.style.setProperty("--pull-x", x + "px");
        anchor.style.setProperty("--pull-y", y + "px");
      },
    },
  });
  const state = hold.stage ?? (phase !== "idle" ? phase : pinned ? "fixed" : "idle");

  useEffect(() => {
    if (phase === "idle") return;
    const timer = setTimeout(() => {
      finishReset();
      setPhase("idle");
    }, resetDuration);
    return () => clearTimeout(timer);
  }, [phase, finishReset]);

  const showPinned = pinned && phase !== "resetting";
  const status = hold.stage
    ? timeLockCaption(hold.stage, pinned)
    : lockStatus[
        phase === "resetting" || phase === "refreshing"
          ? phase
          : pinned
            ? "fixed"
            : "idle"
      ];
  return (
    <DialogSubsection
      caption="When Taken"
      headingId={headingId}
      detail={context}
      beforeHeader={
        <div className={styles.hintSpace} data-pinned={showPinned}>
          <div className={styles.zoneNote} aria-hidden={showPinned}>Journal time · {timezone.replaceAll("_", " ")}</div>
          <div role="tooltip" aria-hidden={!showPinned} id={`${id}-pin-hint`} className={`${hintStyles.surface} ${styles.pinHint}`}>
            This time is pinned for each intake you log. Tap the lock to use the current time again.
          </div>
        </div>
      }
      footer={
        <p className={styles.pinGuide} id={`${id}-timing-help`}>
          Enter when you took the dose. To reuse that time across logs, hold the
          lock or drag it in any direction.
        </p>
      }
    >
      <div
        className={styles.timingBody}
        data-pinned={showPinned}
        data-timing-phase={state}
      >
        <TimePinControl
          buttonRef={button}
          hold={hold}
          state={state}
          pinned={pinned}
          disabled={locked}
          describedBy={`${id}-timing-status ${id}-${showPinned ? "pin-hint" : "timing-help"}`}
        />
        <div
          className={styles.fields}
          data-intake-date-time-fields
          data-timing-pinned={showPinned}
        >
          <TimingField
            pinned={showPinned}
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
            disabled={locked}
            required
            aria-describedby={`${id}-timing-status`}
            data-intake-date
          />
          <TimingField
            pinned={showPinned}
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
            disabled={locked}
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
          {status}. Tap for the current time. Hold or drag in any direction to pin.
        </span>
      </div>
    </DialogSubsection>
  );
}
