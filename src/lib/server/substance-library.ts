import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { AppData, Medication } from "@/lib/domain";
import {
  nameKey,
  reviewLevels,
  substanceColors,
  unusedColor,
  type Substance,
} from "@/features/substances/library";
import {
  ingredientProfile,
  productProfile,
} from "@/features/substances/references";
import { ApiError } from "./api-error";

const shortText = z.string().trim().max(160);
const identity = shortText
  .min(1)
  .refine((v) => !/[+/;]/.test(v), "Use one substance per name.");
export const substanceInput = z
  .object({
    name: identity,
    aliases: z.array(identity).max(40).optional(),
    subcategory: shortText.optional(),
    baseUnit: z.string().trim().max(20).optional(),
    decimalPrecision: z.number().int().min(0).max(8).nullable().optional(),
    severity: z.enum(reviewLevels).nullable().optional(),
    description: z.string().trim().max(4000).optional(),
    notes: z.string().trim().max(4000).optional(),
    color: z
      .string()
      .refine((c) => substanceColors().has(c), "Choose a listed color pair.")
      .optional(),
    medicationIds: z.array(z.string().min(1).max(160)).max(1000).optional(),
    revision: z.number().int().positive().optional(),
  })
  .strict();
type Input = z.infer<typeof substanceInput>;

function namesFor(med: Medication) {
  if (med.activeIngredient?.trim())
    return med.activeIngredient
      .split(/[+/;]/)
      .map((s) => s.trim())
      .filter(Boolean);
  const known = productProfile(med.name);
  return known ? [known.name] : [];
}
function matching(records: Substance[], name: string) {
  const key = nameKey(name);
  return records.find((record) =>
    [record.name, ...record.aliases].some((n) => nameKey(n) === key),
  );
}
function makeRecord(
  name: string,
  records: Substance[],
  color?: string,
): Substance {
  const profile = ingredientProfile(name);
  return {
    id: randomUUID(),
    name: profile?.name ?? name,
    aliases: profile?.aliases ?? [],
    subcategory: profile?.subcategory ?? "",
    description: profile?.description ?? "",
    notes: profile?.notes ?? "",
    source: profile?.source ?? "",
    baseUnit: profile?.baseUnit ?? "",
    decimalPrecision: profile ? 2 : null,
    severity: profile?.severity ?? null,
    medicationIds: [],
    revision: 1,
    color: color ?? unusedColor(new Set(records.map((s) => s.color))),
  };
}
function relink(records: Substance[], id: string, names: string[]) {
  const next = new Set(
    names.map((name) => {
      const known = ingredientProfile(name);
      let record =
        matching(records, name) ?? (known && matching(records, known.name));
      if (!record) {
        record = makeRecord(name, records);
        records.push(record);
      }
      return record.id;
    }),
  );
  for (const record of records) {
    if (record.medicationIds.includes(id) === next.has(record.id)) continue;
    record.medicationIds = next.has(record.id)
      ? [...record.medicationIds, id]
      : record.medicationIds.filter((m) => m !== id);
    record.revision++;
  }
}

/** Existing journals materialize shared records once, inside the repository's revision-checked write. */
export function needsSubstanceMigration(state: AppData) {
  return (
    !state.activeSubstances &&
    state.medications.some((m) => namesFor(m).length > 0)
  );
}
export function migrateSubstances(state: AppData) {
  if (!needsSubstanceMigration(state)) return;
  const records: Substance[] = [];
  for (const med of state.medications) relink(records, med.id, namesFor(med));
  state.activeSubstances = records;
}

/** Observe only identity edits. Archiving, changing strength and logging intakes preserve links. */
export function trackMedicationLinks(state: AppData) {
  const before = new Map(
    state.medications.map((m) => [m.id, [m.name, m.activeIngredient] as const]),
  );
  return () => {
    for (const med of state.medications) {
      const prior = before.get(med.id);
      before.delete(med.id);
      if (
        prior &&
        prior[1] === med.activeIngredient &&
        (med.activeIngredient || prior[0] === med.name)
      )
        continue;
      const names = med.activeIngredient === "" && prior ? [] : namesFor(med);
      if (names.length || state.activeSubstances)
        relink((state.activeSubstances ??= []), med.id, names);
    }
    if (state.activeSubstances)
      for (const id of before.keys()) relink(state.activeSubstances, id, []);
  };
}

export function saveSubstance(state: AppData, input: Input, id?: string) {
  const records = (state.activeSubstances ??= []);
  const existing = records.find((s) => s.id === id);
  if (id && !existing)
    throw new ApiError(404, "This substance no longer exists.");
  if (existing && existing.revision !== input.revision)
    throw new ApiError(
      409,
      "This record changed. Reopen it to edit the latest version.",
    );
  const base = existing ?? makeRecord(input.name, records, input.color);
  const next: Substance = {
    ...base,
    ...input,
    source:
      !existing || nameKey(existing.name) !== nameKey(input.name)
        ? (ingredientProfile(input.name)?.source ?? "")
        : base.source,
    revision: existing ? existing.revision + 1 : 1,
  };
  const canonical = ingredientProfile(next.name)?.name;
  const aliases = canonical ? [...next.aliases, canonical] : next.aliases;
  next.aliases = [
    ...new Map(
      aliases
        .filter((a) => nameKey(a) !== nameKey(next.name))
        .map((a) => [nameKey(a), a]),
    ).values(),
  ];
  next.medicationIds = [...new Set(next.medicationIds)];
  const other = records.filter((r) => r.id !== base.id);
  if (
    [next.name, ...next.aliases].some(
      (n) =>
        matching(other, n) || matching(other, ingredientProfile(n)?.name ?? n),
    )
  )
    throw new ApiError(
      409,
      "That name or alias already belongs to a substance.",
    );
  if (other.some((r) => r.color === next.color))
    throw new ApiError(409, "That color pair is in use. Choose another.");
  const medIds = new Set(state.medications.map((m) => m.id));
  if (next.medicationIds.some((m) => !medIds.has(m)))
    throw new ApiError(400, "A selected medication is no longer available.");
  if (existing) records[records.indexOf(existing)] = next;
  else records.push(next);
  // Keep the existing medication editor, references and intake captions readable after a rename or relink.
  for (const med of state.medications) {
    const had = existing?.medicationIds.includes(med.id) ?? false;
    const has = next.medicationIds.includes(med.id);
    if (had === has && !(has && existing?.name !== next.name)) continue;
    const label = records
      .filter((r) => r.medicationIds.includes(med.id))
      .map((r) => r.name)
      .join(" / ");
    if (label.length > 160)
      throw new ApiError(
        400,
        "The combined ingredient names exceed this medication’s 160-character field.",
      );
    med.activeIngredient = label;
  }
}
