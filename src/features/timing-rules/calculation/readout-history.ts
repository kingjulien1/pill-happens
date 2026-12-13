/**
 * Presentation calculations for the intake dialog's timing history. All instants
 * are epoch milliseconds. Each history belongs to exactly one scope and target:
 * overlapping rules must not mix their carried balances or duplicate a saved log.
 * The timing index owns chronological replay and excludes the intake being edited.
 */
import type { Intake } from "@/lib/domain";
import { afterInstant } from "../timing-rules";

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
 * Select all still-active saved entries and fill any remaining slots up to three
 * with the most recent cleared entries. Drafts are displayed separately. Future
 * intakes cannot displace a saved row before their Time Taken.
 * @param entries Chronological snapshots from one rule, or sorted untimed history.
 * @param now Current wall-clock instant, independent of the draft's Time Taken.
 * @returns Newest-first rows with their predecessor's deadline for the calculation.
 */
export function readoutHistory<T extends HistoryEntry>(entries: readonly T[], now: number) {
  const rows = [];
  for (let i = afterInstant(entries, now) - 1; i >= 0; i--) {
    const row = entries[i];
    // For a fixed rule, advancing a nonnegative quantity cannot move its capped
    // deadline backwards. After the first cleared row, every older row is cleared.
    if (rows.length >= 3 && (row.clears === undefined || row.clears <= now))
      break;
    rows.push({ ...row, previousDeadline: entries[i - 1]?.clears });
  }
  return rows;
}
