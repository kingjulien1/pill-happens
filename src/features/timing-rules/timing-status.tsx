"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { MedicationGlyph } from "@/features/medications/medication-icon";
import { LockKeyhole } from "lucide-react";
import { toLocalInput, type AppData, type Intake } from "@/lib/domain";
import {
  intervalText,
  timingBadges,
  timingIndex,
  type TimingWindow,
} from "./timing-rules";
import { TimingSubjectGlyph } from "./timing-subject-glyph";
import type { LockPreview } from "./timing-rules";
import { cardCountdown } from "./calculation/lock-time";
import styles from "./timing-status.module.css";

const emptyClock = () => 0;

/** Only ticking countdowns subscribe. The final tick lands on the exact clearance instant. */
export function useRuleClock(
  until: number,
  fallback: number,
  tick: 1000 | 60000 = 1000,
) {
  // Align each tick to the deadline, including its millisecond fraction.
  const offset = until % tick;
  const subscribe = useCallback(
    (notify: () => void) => {
      let timer: ReturnType<typeof setTimeout>;
      function schedule() {
        const now = Date.now();
        const remaining = until - now;
        if (remaining > 0)
          timer = setTimeout(
            () => {
              notify();
              schedule();
            },
            Math.min(remaining, tick - ((now - offset) % tick)),
          );
      }
      schedule();
      return () => clearTimeout(timer);
    },
    [until, tick, offset],
  );
  const read = useCallback(() => {
    const current = Date.now();
    return current >= until ? until : current - ((current - offset) % tick);
  }, [until, tick, offset]);
  return Math.max(fallback, useSyncExternalStore(subscribe, read, emptyClock));
}

export function remainingText(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60].map((n) =>
    String(n).padStart(2, "0"),
  );
  if (seconds >= 3600) parts.unshift(String(Math.floor(seconds / 3600)));
  return parts.join(":");
}

const Badges = createContext<ReadonlyMap<string, TimingWindow>>(new Map());
export function TimelineTimingRules({
  data,
  children,
}: {
  data: AppData;
  children: ReactNode;
}) {
  const index = useMemo(() => timingIndex(data), [data]);
  const until = useMemo(() => {
    let last = 0;
    for (const series of index.series.values())
      last = Math.max(last, series.entries.at(-1)?.clears ?? 0);
    return last;
  }, [index]);
  const now = useRuleClock(until, 0);
  const badges = useMemo(() => timingBadges(index, now), [index, now]);
  return <Badges.Provider value={badges}>{children}</Badges.Provider>;
}

export function useIntakeTimingWindow(entryId: string) {
  return useContext(Badges).get(entryId);
}

export function IntakeTimingBadge({
  window,
  id,
  className,
}: {
  className: string;
  window: TimingWindow;
  id: string;
}) {
  const now = useRuleClock(window.clears, 0);
  const remaining = window.clears - now;
  const seconds = Math.ceil(remaining / 1000);
  if (remaining <= 0) return null;
  const units =
    seconds >= 3600
      ? "hours and minutes"
      : seconds >= 60
        ? "minutes and seconds"
        : "seconds";
  const countdown = cardCountdown(remaining);
  return (
    <span
      className={className}
      id={id}
      data-intake-cooldown="waiting"
      title={countdown + " remaining (" + units + ")"}
    >
      <LockKeyhole aria-hidden="true" />
      {countdown}
      <span className="sr-only"> {units} remaining on logging interval</span>
    </span>
  );
}

function durationLabel(ms: number) {
  if (ms > 0 && ms < 60_000) return "<1m";
  return intervalText(Math.floor(Math.max(0, ms) / 60_000));
}

export function TimingReadout({
  entry,
  priorIcon,
  medicationName,
  medicationIcon,
  subject,
  projection,
  proposed,
  now,
  zone,
}: {
  entry?: Intake;
  priorIcon?: string;
  medicationName?: string;
  medicationIcon?: string;
  subject?: string;
  projection?: LockPreview;
  proposed: number;
  now: number;
  zone: string;
}) {
  const validTime = Number.isFinite(proposed) && proposed > 0;
  if (!entry && !(validTime && medicationName)) return null;
  const priorAt = entry ? Date.parse(entry.takenAt) : 0;
  const carried = projection
    ? Math.max(0, (projection.prior?.clears ?? proposed) - proposed)
    : 0;
  const total = projection ? projection.clears - proposed : 0;
  const day = toLocalInput(new Date(validTime ? proposed : now), zone).slice(
    0,
    10,
  );
  function time(at: number) {
    const date = new Date(at);
    const local = toLocalInput(date, zone);
    return (
      <time dateTime={date.toISOString()} title={local.replace("T", " ")}>
        {local.slice(11)}
        {local.slice(0, 10) !== day && <small>{local.slice(0, 10)}</small>}
      </time>
    );
  }
  function row(
    tone: string,
    at: number,
    label: string,
    glyph: ReactNode,
    name: string | undefined,
    value: ReactNode,
  ) {
    return (
      <div className={styles.timelineRow} data-tone={tone}>
        <b className={styles.startTime}>{time(at)}</b>
        <span className={styles.ruleLine} aria-hidden="true" />
        <span>
          {label}{" "}
          <b className={styles.priorMedication}>
            {glyph}
            {name}
          </b>
        </span>
        <span className={styles.result}>{value}</span>
      </div>
    );
  }
  const scopeGlyph = projection && (
    <TimingSubjectGlyph
      rule={projection.rule}
      medicationIcon={medicationIcon}
    />
  );
  return (
    <div className={styles.readout} data-timing-readout>
      {entry &&
        row(
          "prior",
          priorAt,
          "Prior Log Of",
          <MedicationGlyph icon={priorIcon} />,
          entry.medicationName,
          <>
            <b>{durationLabel(Math.abs(now - priorAt))}</b>{" "}
            {now >= priorAt ? "ago" : "from now"}
          </>,
        )}
      {validTime &&
        medicationName &&
        row(
          "upcoming",
          proposed,
          "About to Log",
          <MedicationGlyph icon={medicationIcon} />,
          medicationName,
          projection &&
            (carried > 0 ? (
              <>
                <b>{durationLabel(carried)}</b> before lock clears
              </>
            ) : (
              "No prior lock"
            )),
        )}
      {projection && (
        <>
          {row(
            "draft",
            proposed,
            "Draft Log for",
            scopeGlyph,
            subject,
            <b>+{durationLabel(total - carried)}</b>,
          )}
          {row(
            "total",
            now,
            "Sets new Lock for",
            scopeGlyph,
            subject,
            <>
              <b>{durationLabel(total)}</b>
              {total === projection.rule.minutes * 60_000 && " (cap)"}{" "}
              <span className={styles.deadline}>
                until {time(projection.clears)}
              </span>
            </>,
          )}
        </>
      )}
    </div>
  );
}
