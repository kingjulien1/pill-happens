import type { Medication } from "@/lib/domain";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "../lib/medication-categories";

export type IngredientGroup = { label: string; medications: Medication[] };
export type LibraryGroup = {
  category?: string;
  ingredients: IngredientGroup[];
  singles: Medication[];
};

function byIngredient(medications: Medication[]): LibraryGroup {
  const groups = new Map<string, IngredientGroup>();
  for (const medication of medications) {
    const label =
      medication.activeIngredient?.trim().replace(/\s+/g, " ") ?? "";
    const key = label.toLowerCase();
    const group = groups.get(key) ?? { label, medications: [] };
    group.medications.push(medication);
    groups.set(key, group);
  }
  const ingredients = [...groups.values()].filter(
    (group) => group.label && group.medications.length > 1,
  );
  const grouped = new Set(ingredients.flatMap((group) => group.medications));
  return { ingredients, singles: medications.filter((m) => !grouped.has(m)) };
}

/** A medication with several categories appears once. Larger shared categories take priority. */
export function groupLibrary(
  medications: Medication[],
  ingredientsOnly = false,
): LibraryGroup[] {
  if (ingredientsOnly) return [byIngredient(medications)];
  const members = new Map<string, Medication[]>();
  for (const medication of medications) {
    for (const id of getMedicationCategories(medication)) {
      const label = getMedicationCategory(id).label;
      const group = members.get(label) ?? [];
      group.push(medication);
      members.set(label, group);
    }
  }
  const used = new Set<Medication>();
  const result: LibraryGroup[] = [];
  for (const [category, items] of [...members].sort(
    (a, b) => b[1].length - a[1].length,
  )) {
    const remaining = items.filter((m) => !used.has(m));
    if (remaining.length < 2) continue;
    remaining.forEach((m) => used.add(m));
    result.push({ category, ...byIngredient(remaining) });
  }
  const singles = medications.filter((m) => !used.has(m));
  if (singles.length) result.push(byIngredient(singles));
  return result;
}
