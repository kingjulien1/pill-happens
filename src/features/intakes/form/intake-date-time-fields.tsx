"use client";

/** Shared date and time controls for new and existing intakes. The parent owns
 * the saved timestamp and pin preference. This module owns native field focus,
 * pin gestures, their visual feedback, and the destination-day summary.
 */

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  CalendarClock,
  ClockCheck,
  Hourglass,
  KeyRound,
  LockKeyhole,
  Stamp,
  Timer,
  TimerReset,
  type LucideIcon,
} from "lucide-react";
import { useHoldPress } from "@/hooks/use-hold-press";
import { HoldCountdown, timeLockCaption } from "./time-lock-countdown";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDay, toLocalInput } from "@/lib/domain";
import styles from "./intake-date-time-fields.module.css";

const TIME_LOCK_PRESS = { delay: 300, duration: 2333 };
const TIME_LOCK_PULL_DISTANCE = 64;

type Phase =
  "idle" | "waiting" | "entering" | "settling" | "resetting" | "refreshing";
const timeLockIcons = Object.entries({
  idle: Timer,
  waiting: CalendarClock,
  charging: Hourglass,
  ready: ClockCheck,
  entering: KeyRound,
  settling: Stamp,
  fixed: LockKeyhole,
  refreshing: TimerReset,
} satisfies Record<
  Exclude<Phase, "resetting"> | "charging" | "ready" | "fixed",
  LucideIcon
>);
type IntakeTimingSectionProps = {
  headingId: string;
  trackingDay: string;
  dayEntryCount: number;
  savedDay?: string;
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

const revealDuration = 580;
const manualEntryDuration = 700;
const unlockDuration = 1500;
const refreshDuration = 460;
const lockStatus = {
  idle: "Unlocked",
  fixed: "Locked",
  resetting: "Unlocking…",
  refreshing: "Refreshing…",
} as const;

/** Render the icon/label pair only while both fields share a pinned timestamp. */
function PinnedFieldStatus() {
  return (
    <span aria-hidden="true" className={styles.labelStatus}>
      <LockKeyhole className={styles.indicator} />
      <span>Locked</span>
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
        {pinned && <PinnedFieldStatus />}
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

/** The single gesture target for both fields. Keep the countdown in the same
 * positioned anchor as the button so its dial follows a downward pull.
 */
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
  const { chargeDuration } = hold;
  return (
    <div className={styles.pinAnchor}>
      <Button
        ref={buttonRef}
        type="button"
        variant="outline"
        size="icon"
        className={`${styles.lockControl} ${styles.resetButton}`}
        aria-label="Time Lock"
        title={
          pinned
            ? "Use current time · Hold or pull down to relock"
            : "Tap for now · Hold or pull down to lock"
        }
        {...hold.handlers}
        disabled={disabled}
        aria-pressed={pinned}
        aria-describedby={describedBy}
        data-intake-time-reset
        data-base-ui-swipe-ignore=""
        data-state={state}
        data-feedback={hold.feedback ?? undefined}
        style={
          {
            "--charge-duration": `${chargeDuration}ms`,
            "--key-duration": `${manualEntryDuration}ms`,
            "--settle-duration": `${revealDuration}ms`,
            "--unlock-duration": `${unlockDuration}ms`,
            "--refresh-duration": `${refreshDuration}ms`,
          } as CSSProperties
        }
      >
        <span className={styles.face} aria-hidden="true">
          {timeLockIcons.map(([phaseName, Icon]) => (
            <span
              key={phaseName}
              className={styles.glyph}
              data-glyph={phaseName}
              data-current={
                phaseName === state ||
                (phaseName === "idle" && state === "resetting") ||
                undefined
              }
            >
              <Icon
                className={styles.pinIcon}
                strokeWidth={
                  phaseName === "fixed" ? 2.15 * (1 + 1 / 9.35) : 2.15
                }
              />
            </span>
          ))}
        </span>
      </Button>
      {hold.feedback && state !== "resetting" && (
        <HoldCountdown
          phase={hold.feedback}
          pinned={pinned}
          chargeDuration={chargeDuration}
          getChargeElapsed={hold.getChargeElapsed}
        />
      )}
    </div>
  );
}

/** Pin immediately; celebrate only after leaving the native date/time controls. */
export function IntakeTimingSection({
  headingId,
  trackingDay,
  dayEntryCount,
  savedDay,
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
  const [motionKey, setMotionKey] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const edited = useRef(false);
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
      if (commitTimer.current !== null) clearTimeout(commitTimer.current);
      finishReset();
    };
  }, [finishReset]);
  const locked = disabled || phase === "resetting" || phase === "refreshing";

  const cancelCommit = () => {
    if (commitTimer.current !== null) clearTimeout(commitTimer.current);
    commitTimer.current = null;
  };
  const focusInput = () => {
    cancelCommit();
    onEditingChange?.(true);
  };
  // Moving between the two native inputs cancels the pending flourish so the
  // pair behaves as a single editor. The timestamp itself is already pinned.
  const commitInput = () => {
    onEditingChange?.(false);
    cancelCommit();
    if (!edited.current || locked) return;
    commitTimer.current = setTimeout(() => {
      commitTimer.current = null;
      edited.current = false;
      setMotionKey((key) => key + 1);
      setPhase(reducedMotion() ? "idle" : "entering");
    }, 180);
  };
  const changeInput = (combined: string) => {
    if (combined === value || locked) return;
    edited.current = true;
    if (!pinned) setPhase("waiting");
    onChange(combined);
  };
  const resetTiming = () => {
    if (locked || resetting.current) return;
    cancelCommit();
    edited.current = false;
    resetting.current = true;
    onResettingChange?.(true);
    if (reducedMotion()) {
      finishReset();
      setPhase("idle");
    } else setPhase(pinned ? "resetting" : "refreshing");
  };
  const fixTiming = () => {
    if (locked || resetting.current) return;
    cancelCommit();
    edited.current = false;
    onFix();
    setPhase(reducedMotion() ? "idle" : "settling");
  };
  const hold = useHoldPress(locked, resetTiming, fixTiming, {
    ...TIME_LOCK_PRESS,
    downwardPull: {
      distance: TIME_LOCK_PULL_DISTANCE,
      onProgress(progress) {
        const anchor = button.current?.parentElement;
        if (!anchor) return;
        anchor.toggleAttribute("data-pulling", progress !== null);
        if (progress === null) anchor.style.removeProperty("--time-lock-pull");
        else anchor.style.setProperty("--time-lock-pull", String(progress));
      },
    },
  });
  const state =
    hold.stage ??
    (phase === "resetting" || phase === "refreshing"
      ? phase
      : pinned
        ? phase === "idle"
          ? "fixed"
          : phase
        : "idle");

  // Give finite transitions a deadline even if motion is interrupted or the
  // OS changes its motion preference before an animationend could fire.
  useEffect(() => {
    const durations = {
      entering: manualEntryDuration,
      settling: revealDuration,
      resetting: unlockDuration,
      refreshing: refreshDuration,
    };
    if (phase === "idle" || phase === "waiting") return;
    const timer = setTimeout(() => {
      finishReset();
      setPhase(phase === "entering" && !reducedMotion() ? "settling" : "idle");
    }, durations[phase]);
    return () => clearTimeout(timer);
  }, [phase, motionKey, finishReset]);

  useEffect(() => {
    const control = button.current;
    if (!control) return;
    let visible = false;
    const sync = () => {
      control.dataset.playing = String(visible && !document.hidden);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(control);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      delete control.dataset.playing;
    };
  }, []);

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
      caption="Timing"
      headingId={headingId}
      context={context}
      detail={
        <span className={styles.lockCaption} data-pinned={showPinned}>
          {hold.stage || locked
            ? status
            : pinned
              ? "Tap to unlock"
              : "Hold to lock"}
        </span>
      }
      contextSeparator={
        <svg
          className={styles.timingTicks}
          data-pinned={showPinned}
          viewBox="0 0 26 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M2 5v2m5-4v6m12-6v6m5-4v2" opacity=".55" />
          <path d="M13 1v10" />
        </svg>
      }
      description={
        <span id={`${id}-timing-help`}>
          For doses taken together, pin the time once and log each medication
          separately.
        </span>
      }
    >
      <div
        className={styles.timingBody}
        data-pinned={showPinned}
        data-timing-phase={state}
      >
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
              // Native pickers can commit without moving focus away from the field.
              if (event.nativeEvent.type === "change") commitInput();
            }}
            onFocus={focusInput}
            onBlur={commitInput}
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
              if (event.nativeEvent.type === "change") commitInput();
            }}
            onFocus={focusInput}
            onBlur={commitInput}
            disabled={locked}
            required
            aria-describedby={`${id}-timing-status`}
            data-intake-clock
          />
        </div>
        <aside className={styles.guideGroup} aria-label="Timing notes">
          <hr className={styles.guideDivider} />
          <div className={styles.logDestination}>
            <span>
              {trackingDay ? (
                <>
                  <strong>{dayEntryCount}</strong>{" "}
                  {dayEntryCount === 1 ? "Logged Entry" : "Logged Entries"}
                </>
              ) : (
                "Day log pending"
              )}
            </span>
            <TimePinControl
              buttonRef={button}
              hold={hold}
              state={state}
              pinned={pinned}
              disabled={locked}
              describedBy={`${id}-timing-status ${id}-timing-help`}
            />
            {trackingDay && savedDay && trackingDay !== savedDay ? (
              <p>
                This edit moves the entry from {formatDay(savedDay)} to{" "}
                {formatDay(trackingDay)}.
              </p>
            ) : trackingDay && trackingDay !== date ? (
              <p>
                {time} falls before 06:00, so this dose goes in the previous
                day’s log.
              </p>
            ) : null}
          </div>
          <span
            className="sr-only"
            role="status"
            aria-atomic="true"
            id={`${id}-timing-status`}
          >
            {status}
          </span>
        </aside>
      </div>
    </DialogSubsection>
  );
}
