/**
 * Build a medication picker's usage summary from recorded intakes. Counts describe
 * journal habits, independent of strength, quantity and any timing rule. A route
 * shortcut is an editable logging convenience and never modifies a saved entry.
 */
import type { Intake, Medication } from "@/lib/domain";
import { intakeHistoryIndex } from "@/features/intakes/lib/intake-history-index";
import {
  isIntakeRoute,
  type IntakeRoute,
} from "@/features/intakes/lib/intake-routes";
import { sortMedicationsByUsage } from "@/features/medications/lib/medication-usage";

export type RouteChoice = { value: IntakeRoute; count: number };

/**
 * Rank selectable medications by entry count. Use the upper quartile of the
 * nonempty catalog, with a floor of four logs, to distinguish a repeated habit
 * from a single observation. Archived/otherwise unavailable choices cannot
 * raise the threshold. Only positive observations participate in the quartile.
 *
 * A shortcut needs at least two observations of that specific route. Keep
 * alternatives with at least two thirds of the leading route's frequency.
 * Unknown/unspecified historical routes still count as logs but are never
 * suggested. For ties use most recent recorded use, then stable route ID.
 *
 * @param medications Selectable catalog for this particular field.
 * @param entries Immutable journal intake history. Its shared weak index is
 * reused across openings and released when the source snapshot is discarded.
 * @returns One row per medication, with its leading route first when eligible.
 */
export function medicationChoices(
  medications: readonly Medication[],
  entries: readonly Intake[],
) {
  const index = intakeHistoryIndex(entries);
  const ordered = sortMedicationsByUsage(medications, entries);
  const counts = ordered.map((m) => index.counts.get(m.id) ?? 0);
  const observed = counts.filter(Boolean);
  const threshold = Math.max(4, observed[Math.floor(observed.length / 4)] ?? 0);
  return ordered.map((medication, i) => {
    const count = counts[i];
    const routes: RouteChoice[] = [];
    if (count >= threshold) {
      const ranked = Array.from(index.routes.get(medication.id) ?? [])
        .flatMap(([value, stat]) =>
          isIntakeRoute(value) && value !== "unspecified" && stat.count >= 2
            ? [{ value, ...stat }]
            : [],
        )
        .sort(
          (a, b) =>
            b.count - a.count ||
            b.latest - a.latest ||
            a.value.localeCompare(b.value),
        );
      for (const route of ranked) {
        if (route.count * 3 < ranked[0].count * 2) break;
        routes.push({ value: route.value, count: route.count });
      }
    }
    return { medication, count, routes };
  });
}
