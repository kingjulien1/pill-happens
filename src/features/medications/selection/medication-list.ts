import type { Medication } from "@/lib/domain";
import { getMedicationCategories } from "../lib/medication-categories";

export const categoryFilters = [
  { value: "benzodiazepine", label: "Benzodiazepines" },
  { value: "sleep-aid", label: "Sleep medications" },
  { value: "mood-stabilizer", label: "Mood stabilizers" },
  { value: "antipsychotic", label: "Antipsychotics" },
];

export const medicationOrders = [
  { value: "usage", label: "Most used" },
  { value: "recent", label: "Last logged" },
  { value: "name", label: "Name A–Z" },
] as const;

export type MedicationOrder = (typeof medicationOrders)[number]["value"];

/** Keep usage order as a stable tiebreaker and include a multi-category medication once. */
export function orderMedicationList(
  ranked: Medication[],
  order: MedicationOrder,
  lastUse: ReadonlyMap<string, number>,
  category = "all",
) {
  const matches =
    category === "all"
      ? ranked
      : ranked.filter((medication) =>
          getMedicationCategories(medication).some((id) => id === category),
        );
  if (order === "name")
    return [...matches].sort((a, b) => a.name.localeCompare(b.name));
  if (order === "recent")
    return [...matches].sort(
      (a, b) => (lastUse.get(b.id) ?? 0) - (lastUse.get(a.id) ?? 0),
    );
  return matches;
}
