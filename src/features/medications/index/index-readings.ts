import type { Medication } from "@/lib/domain";
import {
  getMedicationCategories,
  getMedicationCategory,
  type MedicationCategory,
} from "../lib/medication-categories";
import {
  orderMedicationList,
  type MedicationOrder,
} from "../selection/medication-list";

export type CategoryKey = MedicationCategory | "unassigned";
export const categoryName = (id: CategoryKey) =>
  id === "unassigned" ? "Uncategorized" : getMedicationCategory(id).label;

/** In the full cabinet each preparation has one home. A category filter also
 * retrieves preparations with that secondary label, including benched ones. */
export function categoryIndex(
  ranked: Medication[],
  counts: ReadonlyMap<string, number>,
  lastUse: ReadonlyMap<string, number>,
  selected: CategoryKey | "all",
  order: MedicationOrder,
) {
  const available = new Set<CategoryKey>();
  const groups = new Map<
    CategoryKey,
    {
      id: CategoryKey;
      medications: Medication[];
      count: number;
      latest: number;
    }
  >();
  for (const med of orderMedicationList(ranked, order, lastUse)) {
    const categories: CategoryKey[] = getMedicationCategories(med);
    if (!categories.length) categories.push("unassigned");
    for (const id of categories) available.add(id);
    if (selected !== "all" && !categories.includes(selected)) continue;
    const id = selected === "all" ? categories[0] : selected;
    const group = groups.get(id) ?? {
      id,
      medications: [],
      count: 0,
      latest: -Infinity,
    };
    group.medications.push(med);
    group.count += counts.get(med.id) ?? 0;
    group.latest = Math.max(group.latest, lastUse.get(med.id) ?? -Infinity);
    groups.set(id, group);
  }
  const byName = (a: CategoryKey, b: CategoryKey) =>
    categoryName(a).localeCompare(categoryName(b));
  return {
    options: [...available].sort(byName),
    groups: [...groups.values()].sort((a, b) => {
      if (order === "usage" && a.count !== b.count) return b.count - a.count;
      if (order === "recent" && a.latest !== b.latest)
        return b.latest - a.latest;
      return byName(a.id, b.id);
    }),
  };
}
