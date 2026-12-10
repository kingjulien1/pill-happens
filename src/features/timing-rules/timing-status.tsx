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
import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { toLocalInput, type AppData, type Intake } from "@/lib/domain";
import {
  intervalText,
  timingBadges,
  timingIndex,
  type TimingWindow,
} from "./timing-rules";
import { cardCountdown } from "./calculation/lock-time";
import styles from "./timing-status.module.css";

const emptyClock = () => 0;

/** Only ticking countdowns subscribe. The final tick lands on the exact clearance instant. */
export function useRuleClock(until: number, fallback: number, tick: 1000 | 60000 = 1000) {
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
  const active = seconds > 0;
  const units = seconds >= 3600 ? "hours and minutes" : seconds >= 60 ? "minutes and seconds" : "seconds";
  const Icon = active ? LockKeyhole : LockKeyholeOpen;
  return (
    <span className={className}
      id={id}
      data-intake-cooldown={active ? "waiting" : "cleared"}
      title={
        active
          ? cardCountdown(remaining) + " remaining (" + units + ")"
          : "Logging interval cleared"
      }
    >
      <Icon aria-hidden="true" />
      {!active && <span className="sr-only">Logging interval </span>}
      {active ? cardCountdown(remaining) : "Cleared"}
      {active && (
        <span className="sr-only"> {units} remaining on logging interval</span>
      )}
    </span>
  );
}

/** One factual reference for either intake form. Use the logged medication
 * snapshot for the name, including when a category rule spans medications.
 */
export function TimingReadout({ entry, icon, now, zone }: {
  entry: Intake;
  icon?: string;
  now: number;
  zone: string;
}) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(entry.takenAt)) / 60_000));
  return (
    <div className={styles.readout} data-timing-readout>
      <time dateTime={entry.takenAt}><b>{toLocalInput(entry.takenAt, zone).slice(11, 16)}</b></time>
      <span aria-hidden="true">–</span>
      <span>Prior Log Of</span>
      <b className={styles.priorMedication}><MedicationGlyph icon={icon} />{entry.medicationName}</b>
      <span aria-hidden="true">–</span>
      <span><b>{intervalText(minutes)}</b> ago</span>
    </div>
  );
}
