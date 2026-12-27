import type { Medication } from "@/lib/domain";
import { getMedicationCategories } from "../lib/medication-categories";

export const categoryFilters = [
  { value: "benzodiazepine", label: "Benzodiazepines" },
  { value: "sleep-aid", label: "Sleep medications" },
  { value: "mood-stabilizer", label: "Mood stabilizers" },
  { value: "antipsychotic", label: "Antipsychotics" },
];

/** The input already follows usage order. A category narrows that flat list
 * without repeating cards for medications with more than one category. */
export function orderMedicationList(
  ranked: Medication[],
  order: string,
  lastUse: ReadonlyMap<string, number>,
) {
  if (order === "usage") return ranked;
  if (order === "name")
    return [...ranked].sort((a, b) => a.name.localeCompare(b.name));
  if (order === "recent")
    return [...ranked].sort(
      (a, b) => (lastUse.get(b.id) ?? 0) - (lastUse.get(a.id) ?? 0),
    );
  return ranked.filter((m) =>
    getMedicationCategories(m).some((id) => id === order),
  );
}
