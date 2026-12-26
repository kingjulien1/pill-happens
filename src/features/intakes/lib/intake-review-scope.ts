import type { AppData } from "@/lib/domain";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "@/features/medications/lib/medication-categories";
import { nameKey } from "@/features/substances/library";

/** Use library membership, even when no timing rule or recent intake exists. */
export function intakeReviewScope(
  data: Pick<AppData, "medications" | "activeSubstances">,
  id: string,
) {
  const subject = data.medications.find((m) => m.id === id);
  if (!subject) return;
  const members = new Set([id]);
  const labels = new Set<string>();
  const categories = getMedicationCategories(subject);
  for (const category of categories) {
    const peers = data.medications.filter(
      (m) => m.id !== id && getMedicationCategories(m).includes(category),
    );
    if (!peers.length) continue;
    labels.add(getMedicationCategory(category).label);
    peers.forEach((m) => members.add(m.id));
  }
  if (labels.size) return { members, label: [...labels].join(" / ") };
  const names = new Map<string, string>();
  const aliases = new Map<string, string>();
  const linked = new Map<string, Set<string>>();
  for (const s of data.activeSubstances ?? []) {
    const key = nameKey(s.name);
    names.set(key, s.name);
    for (const alias of [s.name, ...s.aliases])
      aliases.set(nameKey(alias), key);
    for (const medId of s.medicationIds) {
      const keys = linked.get(medId) ?? new Set<string>();
      keys.add(key);
      linked.set(medId, keys);
    }
  }
  const substances = (m: typeof subject) => {
    const keys = new Set(linked.get(m.id));
    for (const raw of m.activeIngredient?.split(/[+/;]/) ?? []) {
      const key = aliases.get(nameKey(raw)) ?? nameKey(raw);
      if (key) {
        keys.add(key);
        if (!names.has(key)) names.set(key, raw.trim());
      }
    }
    return keys;
  };
  const keys = substances(subject);
  if (!keys.size) return;
  for (const m of data.medications) {
    if (m.id === id) continue;
    for (const key of substances(m))
      if (keys.has(key)) {
        members.add(m.id);
        labels.add(names.get(key)!);
      }
  }
  if (labels.size) return { members, label: [...labels].join(" / ") };
}
