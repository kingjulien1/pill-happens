import type { Medication } from "@/lib/domain";
import { getMedicationCategories } from "@/features/medications/lib/medication-categories";

export type ShelfMedication = Pick<Medication, "id"> &
  Partial<
    Pick<Medication, "form" | "categories" | "isOpioid" | "isBenzodiazepine">
  >;

/** Count each represented medication, form and category once, including legacy labels.
 * An unselected draft still contributes to the draft count without inventing a medication.
 */
export function shelfCoverage(medications: Iterable<ShelfMedication>) {
  const ids = new Set<string>();
  const categories = new Set<string>();
  const forms = new Set<string>();
  for (const medication of medications) {
    if (!medication.id || ids.has(medication.id)) continue;
    ids.add(medication.id);
    if (medication.form) forms.add(medication.form);
    for (const category of getMedicationCategories(medication))
      categories.add(category);
  }
  return {
    medications: ids.size,
    categories: categories.size,
    types: forms.size,
  };
}
