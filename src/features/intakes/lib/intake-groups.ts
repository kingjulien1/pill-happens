import type { Intake } from "@/lib/domain";

export type IntakeGroup = {
  /** Earliest-taken member; backdating or time edits can legitimately regroup. */
  id: string;
  entries: Intake[];
};

/** Stack the supplied day's intakes in taken-time order. Invalid times remain
 * at the end in their original order. Creation times do not affect ordering. */
export function groupIntakes(entries: readonly Intake[]): IntakeGroup[] {
  const ordered = entries
    .map((entry) => ({ entry, takenAt: Date.parse(entry.takenAt) }))
    .sort((left, right) => {
      if (!Number.isFinite(left.takenAt))
        return Number.isFinite(right.takenAt) ? 1 : 0;
      if (!Number.isFinite(right.takenAt)) return -1;
      return left.takenAt - right.takenAt;
    });
  const first = ordered[0];
  return first
    ? [{ id: first.entry.id, entries: ordered.map(({ entry }) => entry) }]
    : [];
}
