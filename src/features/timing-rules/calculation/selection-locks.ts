/**
 * Read-side timing indexes for immutable client journal snapshots. All components
 * reading the same snapshot share one chronological replay. Server-side writes
 * still use timingIndex directly, since a transaction may mutate its input.
 */
import type { AppData } from "@/lib/domain";
import { afterInstant, timingIndex } from "../timing-rules";

type Index = ReturnType<typeof timingIndex>;
type Cache = { full?: Index; edit?: { id: string; index: Index } };
const indexes = new WeakMap<AppData, Cache>();

/**
 * Exclude the original record when previewing an edit so the intake cannot
 * lock itself. Keep only the most recent edit and the full index per snapshot.
 * Visiting many edit dialogs therefore cannot retain one history per intake.
 */
export function snapshotTimingIndex(data: AppData, excludeId?: string): Index {
  let cache = indexes.get(data);
  if (!cache) indexes.set(data, (cache = {}));
  if (!excludeId) return (cache.full ??= timingIndex(data));
  if (cache.edit?.id !== excludeId)
    cache.edit = { id: excludeId, index: timingIndex(data, excludeId) };
  return cache.edit.index;
}

/**
 * Find the longest currently active capped deadline in the matching rule series.
 * The last entry at or before now determines each balance. Future entries do
 * not lock the present; binary search avoids rescanning history on clock ticks.
 * @param series Independent medication, form and category histories.
 * @param now Current Unix time in milliseconds.
 * @returns Milliseconds remaining, or zero when no rule is active.
 */
export function remainingSelectionLock(
  series: ReturnType<Index["forMedication"]>,
  now: number,
) {
  return (activeSelectionLock(series, now)?.deadline ?? now) - now;
}

/** Keep the winning rule alongside its deadline for labeled countdowns. */
export function activeSelectionLock(
  series: ReturnType<Index["forMedication"]>,
  now: number,
) {
  let active: { rule: (typeof series)[number]["rule"]; deadline: number } | undefined;
  for (const { rule, entries } of series) {
    const latest = entries[afterInstant(entries, now) - 1];
    if (latest && latest.clears > (active?.deadline ?? now))
      active = { rule, deadline: latest.clears };
  }
  return active;
}
