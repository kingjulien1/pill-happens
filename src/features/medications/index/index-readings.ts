import { type MedicationType } from "../lib/medication-types";
import {
  dayIntakes,
  shiftDayKey,
  type AppData,
  type Medication,
} from "@/lib/domain";
import {
  getMedicationCategories,
  getMedicationCategory,
  type MedicationCategory,
} from "../lib/medication-categories";

export type CategoryKey = MedicationCategory | "unassigned";
export const categoryName = (id: CategoryKey) =>
  id === "unassigned" ? "Uncategorized" : getMedicationCategory(id).label;

export function medicationWeek(data: AppData, today: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = shiftDayKey(today, index - 6);
    const entries = dayIntakes(data, day);
    const readings = new Set<string>();
    const preparations = new Map<
      string,
      {
        medicationId: string;
        name: string;
        strength: number;
        form?: MedicationType;
        count: number;
      }
    >();
    for (const entry of entries) {
      readings.add(entry.medicationId);
      const key = JSON.stringify([
        entry.medicationId,
        entry.strengthMg,
        entry.medicationForm,
      ]);
      const reading = preparations.get(key);
      if (reading) reading.count++;
      else
        preparations.set(key, {
          medicationId: entry.medicationId,
          name: entry.medicationName,
          strength: entry.strengthMg,
          form: entry.medicationForm,
          count: 1,
        });
    }
    return { day, count: entries.length, readings, preparations };
  });
}
export type IndexWeek = ReturnType<typeof medicationWeek>;

/** Reuse the tracking-day buckets when a slide is placed in the reader.
 * Filter by saved identity to keep independently tracked preparations separate. */
export function weekForMedication(
  week: IndexWeek,
  medicationId: string,
): IndexWeek {
  return week.map((day) => {
    const preparations = new Map(
      [...day.preparations].filter(([, p]) => p.medicationId === medicationId),
    );
    const count = [...preparations.values()].reduce(
      (sum, p) => sum + p.count,
      0,
    );
    return {
      day: day.day,
      count,
      preparations,
      readings: new Set(count ? [medicationId] : []),
    };
  });
}

export function categoryIndex(
  ranked: readonly Medication[],
  counts: ReadonlyMap<string, number>,
  selected: CategoryKey | "all",
  query: string,
) {
  const available = new Set<CategoryKey>();
  const groups = new Map<
    CategoryKey,
    { id: CategoryKey; medications: Medication[]; count: number }
  >();
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  for (const med of ranked) {
    const categories: CategoryKey[] = getMedicationCategories(med);
    if (!categories.length) categories.push("unassigned");
    for (const category of categories) available.add(category);
    if (selected !== "all" && !categories.includes(selected)) continue;
    if (words.length) {
      const text = [
        med.name,
        med.activeIngredient,
        med.strengthMg + "mg",
        med.form,
        ...categories.map(categoryName),
      ]
        .join(" ")
        .toLocaleLowerCase();
      if (!words.every((word) => text.includes(word))) continue;
    }
    // A preparation occupies one slide. Filtering a secondary category brings
    // all its members together without duplicating them in the complete index.
    const id = selected === "all" ? categories[0] : selected;
    const group = groups.get(id) ?? { id, medications: [], count: 0 };
    group.medications.push(med);
    group.count += counts.get(med.id) ?? 0;
    groups.set(id, group);
  }
  return {
    options: [...available].sort((a, b) =>
      categoryName(a).localeCompare(categoryName(b)),
    ),
    groups: [...groups.values()].sort(
      (a, b) =>
        b.count - a.count ||
        categoryName(a.id).localeCompare(categoryName(b.id)),
    ),
  };
}
