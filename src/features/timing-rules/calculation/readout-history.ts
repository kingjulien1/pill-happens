/**
 * Presentation calculations for the intake dialog's timing history. All instants
 * are epoch milliseconds. Each history belongs to exactly one scope and target:
 * overlapping rules must not mix their carried balances or duplicate a saved log.
 * The timing index owns chronological replay and excludes the intake being edited.
 */
import type { Intake } from "@/lib/domain";
import { afterInstant, type TimingWindow } from "../timing-rules";

export type HistoryEntry = { at: number; entry: Intake; clears?: number };

/** Index a medication without a matching rule. An absent deadline means no lock
 * was configured, so these rows must never claim that a lock has cleared. */
export function untimedHistory(
  intakes: readonly Intake[],
  id: string,
  exclude?: string,
): HistoryEntry[] {
  return intakes
    .filter((entry) => entry.medicationId === id && entry.id !== exclude)
    .map((entry) => ({ entry, at: Date.parse(entry.takenAt) }))
    .filter((row) => Number.isFinite(row.at))
    .sort((a, b) => a.at - b.at || a.entry.id.localeCompare(b.entry.id));
}

/**
 * Describe the increment that actually survived the per-unit cap. A previous
 * deadline contributes only the portion still outstanding at the new Time Taken.
 * Reuse the authoritative replayed (or projected) deadline instead of rounding
 * or applying the dose multiplier a second time.
 * @param at Time Taken of this log or draft in epoch milliseconds.
 * @param clears Its capped deadline from advanceLockTime.
 * @param previousDeadline Capped deadline of the preceding log in this same scope.
 * @returns Milliseconds carried into this entry and milliseconds actually added.
 * @example With 40 minutes carried into a 60-minute cap, another full unit adds
 * only 20 minutes, even though its nominal contribution is 60 minutes.
 */
export function lockContribution(
  at: number,
  clears: number,
  previousDeadline?: number,
) {
  const carried = Math.max(0, (previousDeadline ?? at) - at);
  return { carried, added: Math.max(0, clears - at - carried) };
}

/**
 * Show up to three saved records only after every matching lock has cleared.
 * Binary search excludes future entries, even if they are already in storage.
 */
export function clearedHistory<T extends HistoryEntry>(entries: readonly T[], now: number, active: boolean) {
  if (active) return [];
  const end = afterInstant(entries, now);
  return entries.slice(Math.max(0, end - 3), end).reverse();
}

/**
 * Attribute the balance at the draft time to outstanding slices of the saved
 * rule's capped timeline. Earlier slices are consumed first. A log that did
 * not extend the deadline contributes nothing, even when its lock is active.
 * @param entries Chronologically replayed windows for the projected rule,
 * excluding the original intake when editing.
 * @param at Draft time in epoch milliseconds, inclusive of simultaneous logs.
 * @returns Chronological contributions in milliseconds whose sum is the carry.
 */
export function carriedContributions(entries: readonly TimingWindow[], at: number) {
  const parts: { window: TimingWindow; remaining: number }[] = [];
  for (let i = afterInstant(entries, at) - 1; i >= 0; i--) {
    const window = entries[i];
    if (window.clears <= at) break;
    // Each log owns only the tail it appended to the preceding capped deadline.
    const remaining = window.clears - Math.max(at, entries[i - 1]?.clears ?? at);
    if (remaining > 0) parts.push({ window, remaining });
  }
  return parts.reverse();
}
