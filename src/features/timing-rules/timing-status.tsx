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
import { MedicationCardAnnotation } from "@/features/medications/cards/medication-card-icon";
import { toLocalInput, type AppData, type Intake } from "@/lib/domain";
import {
  intervalText,
  timingBadges,
  timingIndex,
  type TimingWindow,
} from "./timing-rules";
import styles from "./timing-status.module.css";

const emptyClock = () => 0;

/** Only ticking countdowns subscribe. The final tick lands on the exact clearance instant. */
export function useRuleClock(until: number, fallback: number, tick: 1000 | 60000 = 1000) {
  // Whole minutes remaining change on the deadline's second, which can fall anywhere in a minute.
  const offset = tick === 60000 ? until % tick : 0;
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
  const badges = useMemo(() => timingBadges(timingIndex(data)), [data]);
  return <Badges.Provider value={badges}>{children}</Badges.Provider>;
}

export function useIntakeTimingWindow(entryId: string) {
  return useContext(Badges).get(entryId);
}

export function IntakeTimingBadge({
  window,
  id,
}: {
  window: TimingWindow;
  id: string;
}) {
  const now = useRuleClock(window.clears, 0, 60_000);
  const active = window.clears > now;
  return (
    <MedicationCardAnnotation
      id={id}
      data-intake-cooldown={active ? "waiting" : "cleared"}
      title={
        active
          ? "Time remaining on this logging rule"
          : "Logging interval cleared"
      }
    >
      {!active && <span className="sr-only">Logging interval </span>}
      {active ? intervalText(Math.ceil((window.clears - now) / 60_000)) : "Cleared"}
      {active && (
        <span className="sr-only"> remaining on logging interval</span>
      )}
    </MedicationCardAnnotation>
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
