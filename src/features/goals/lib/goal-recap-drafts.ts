import { dayKey, doseMg, type AppData } from "@/lib/domain";
import { getMedicationCategories } from "@/features/medications/lib/medication-categories";
import {
  intakeDraftTimestamp,
  isIntakeFormDraft,
} from "@/features/intakes/lib/intake-form-draft";
import { resolveIntakeQuantity } from "@/features/intakes/lib/intake-quantity";
import {
  hasEditedIntakeTiming,
  INTAKE_TIMING_KEY,
  isIntakeTimingPreference,
} from "@/features/intakes/lib/intake-timing";

type Contribution = { drafts: number; replaced: number; incomplete: number };
export const noDraftContribution: Contribution = {
  drafts: 0,
  replaced: 0,
  incomplete: 0,
};

/** Split a day's projected total into unaffected logs and their proposed replacements. */
export function goalRecapDrafts(
  data: AppData,
  day: string,
  drafts: Readonly<Record<string, { value: unknown }>>,
  today: string,
) {
  const totals = new Map<string, Contribution>();
  const medications = new Map(data.medications.map((med) => [med.id, med]));
  const originals = new Map(data.intakes.map((entry) => [entry.id, entry]));
  const timing = drafts[INTAKE_TIMING_KEY]?.value;
  const preference = isIntakeTimingPreference(timing) ? timing : undefined;
  function add(
    id: string,
    field: keyof Contribution,
    mg: number,
    quantity: number,
  ) {
    const medication = medications.get(id);
    const categories = medication ? getMedicationCategories(medication) : [];
    for (const subject of [
      id,
      ...categories.map((category) => "class:" + category),
    ]) {
      for (const [key, value] of [
        [subject, mg],
        ["count:" + subject, quantity],
      ] as const) {
        const total = totals.get(key) ?? { ...noDraftContribution };
        total[field] = Number((total[field] + value).toFixed(8));
        totals.set(key, total);
      }
    }
  }
  for (const [key, record] of Object.entries(drafts)) {
    if (!key.startsWith("intake:") || !isIntakeFormDraft(record.value))
      continue;
    const draft = record.value;
    const editing = key.startsWith("intake:edit:");
    const original = editing
      ? originals.get(key.slice("intake:edit:".length))
      : undefined;
    if (editing && !original) continue;
    const reminder = /^intake:reminder:(\d{4}-\d{2}-\d{2}):(.+)$/.exec(key);
    const medication = medications.get(draft.medicationId);
    const sameOriginal =
      original?.medicationId === draft.medicationId ? original : undefined;
    if ((!medication || medication.archived) && !sameOriginal) continue;
    const zone = data.settings.timezone;
    let targetDay: string;
    try {
      if (reminder && !draft.reminderUsesTimeLock) targetDay = reminder[1];
      else if (draft.clockMode === "pinned") targetDay = dayKey(intakeDraftTimestamp(draft), zone);
      else if (!draft.clockMode && preference?.mode === "pinned")
        targetDay = dayKey(intakeDraftTimestamp(preference), zone);
      else if (!draft.clockMode && !preference && hasEditedIntakeTiming(draft))
        targetDay = dayKey(intakeDraftTimestamp(draft), zone);
      else if (key === "intake:new:today" || key.startsWith("intake:new:today:") || reminder) targetDay = today;
      else
        targetDay = dayKey(original?.takenAt ?? draft.initialTimestamp, zone);
    } catch {
      continue; // An unfinished local time cannot place a dose on a tracking day.
    }
    const { effectiveQuantity, validQuantity } = resolveIntakeQuantity(
      draft.quantity,
      sameOriginal?.quantity,
      reminder && medication?.id === reminder[2]
        ? (medication.defaultQuantity ?? 1)
        : undefined,
      medication?.decimalPrecision,
    );
    if (!validQuantity || effectiveQuantity === null) {
      if (targetDay === day) add(draft.medicationId, "incomplete", 1, 1);
      continue;
    }
    if (original && dayKey(original.takenAt, zone) === day)
      add(
        original.medicationId,
        "replaced",
        doseMg(original),
        original.quantity,
      );
    if (targetDay === day) {
      const strengthMg = medication?.strengthMg ?? sameOriginal!.strengthMg;
      add(
        draft.medicationId,
        "drafts",
        doseMg({ quantity: effectiveQuantity, strengthMg }),
        effectiveQuantity,
      );
    }
  }
  return totals;
}
