import { shiftDayKey, type Goal } from "@/lib/domain";
import { goalPlanKey } from "./goal-target";

/** Add after the latest reserved day, even when the last checkpoint starts in the future. */
export function nextCheckpointStart(
  goals: readonly Goal[],
  source: Goal,
  today: string,
) {
  const key = goalPlanKey(source);
  const last = goals.reduce((day, goal) => {
    if (goalPlanKey(goal) !== key) return day;
    const through = goal.endsOn ?? goal.startsOn;
    return through > day ? through : day;
  }, "");
  return last >= today && last < "9999-12-31" ? shiftDayKey(last, 1) : today;
}

/** Endpoints are inclusive. An open predecessor yields to a later start.
 * A manually dated interval reserves every day through its chosen end.
 */
export function checkpointConflict(
  goals: readonly Goal[],
  candidate: Goal,
  restoring = false,
) {
  const key = goalPlanKey(candidate);
  const periods = goals
    .filter((g) => goalPlanKey(g) === key)
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  for (const [index, other] of periods.entries()) {
    if (other.id === candidate.id) continue;
    if (other.startsOn === candidate.startsOn)
      return `A checkpoint already starts on ${other.startsOn}. Choose another day.`;
    // Older journals recorded an implicit end only in the chart. Respect that
    // occupied interval on the first write, too. Undo can reconnect linked edges.
    const next = periods[index + 1];
    const automatic = !other.endsOn || other.autoEndsOn;
    const through =
      automatic && next && next.startsOn > other.startsOn
        ? shiftDayKey(next.startsOn, -1)
        : other.endsOn;
    if (
      !(restoring && automatic) &&
      other.startsOn < candidate.startsOn &&
      through &&
      through >= candidate.startsOn
    )
      return `This period is reserved through ${through}. Choose a later start or a gap before it.`;
    if (
      other.startsOn > candidate.startsOn &&
      candidate.endsOn &&
      candidate.endsOn >= other.startsOn
    )
      return `Another checkpoint starts on ${other.startsOn}. End this one by ${shiftDayKey(other.startsOn, -1)}.`;
  }
}
