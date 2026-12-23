"use client";

import { CompactBadge } from "@/components/ui/compact-badge";
import { snapshotTimingIndex } from "@/features/timing-rules/calculation/selection-locks";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { LockKeyhole } from "lucide-react";
import type { AppData } from "@/lib/domain";
import {
  timingBadgeSchedule,
  type TimingWindow,
} from "./timing-rules";
import { useRuleClock } from "./use-rule-clock";
import { cardCountdown } from "./calculation/lock-time";

/** One deadline scheduler per mounted timeline. Cards select a stable window by ID.
 * The countdown inside a visible badge owns the faster, display-only clock.
 */
function createBadgeStore(data: AppData) {
  const index = snapshotTimingIndex(data);
  let snapshot = new Map<string, TimingWindow>();
  let timer: ReturnType<typeof setTimeout>;
  const listeners = new Set<() => void>();

  function update() {
    clearTimeout(timer);
    const { badges, nextChange } = timingBadgeSchedule(index, Date.now());
    snapshot = badges;
    if (Number.isFinite(nextChange)) {
      // Browsers coerce larger delays into a signed 32-bit integer.
      timer = setTimeout(
        update,
        Math.min(2_147_483_647, Math.max(0, nextChange - Date.now())),
      );
    }
    for (const listener of listeners) listener();
  }

  return {
    read: (id: string) => snapshot.get(id),
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (listeners.size === 1) {
        update();
        document.addEventListener("visibilitychange", update);
      }
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          clearTimeout(timer);
          document.removeEventListener("visibilitychange", update);
        }
      };
    },
  };
}

const Badges = createContext<ReturnType<typeof createBadgeStore> | null>(null);
const emptyWindow = () => undefined;
const noopSubscribe = () => () => {};

export function TimelineTimingRules({
  data,
  children,
}: {
  data: AppData;
  children: ReactNode;
}) {
  const store = useMemo(() => createBadgeStore(data), [data]);
  return <Badges.Provider value={store}>{children}</Badges.Provider>;
}

/** Preview cards outside a timeline deliberately have no live timing subscription. */
export const ReceiptLockDeadlines = createContext<ReadonlyMap<string, number> | undefined>(undefined);

export function useIntakeLockDeadline(entryId: string) {
  const receipt = useContext(ReceiptLockDeadlines);
  const store = useContext(Badges);
  const read = useCallback(() => store?.read(entryId), [store, entryId]);
  const live = useSyncExternalStore(
    store?.subscribe ?? noopSubscribe,
    read,
    emptyWindow,
  );
  return live?.clears ?? receipt?.get(entryId);
}

export function IntakeTimingBadge({
  clears,
  id,
}: {
  clears: number;
  id: string;
}) {
  const now = useRuleClock(clears, 0);
  const remaining = clears - now;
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
    <CompactBadge
      id={id}
      data-intake-cooldown="waiting"
      title={countdown + " remaining (" + units + ")"}
    >
      <LockKeyhole aria-hidden="true" />
      {countdown}
      <span className="sr-only"> {units} remaining on logging interval</span>
    </CompactBadge>
  );
}
