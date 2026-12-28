import { toLocalInput, type Intake } from "@/lib/domain";

/** Count records in four six-hour wall-clock windows of an already selected tracking day. */
export function countRegisterPeriods(
  entries: readonly Pick<Intake, "takenAt">[],
  timeZone: string,
) {
  const counts = [0, 0, 0, 0];
  for (const { takenAt } of entries) {
    const hour = Number(toLocalInput(takenAt, timeZone).slice(11, 13));
    counts[Math.floor(((hour + 18) % 24) / 6)]++;
  }
  return counts;
}
