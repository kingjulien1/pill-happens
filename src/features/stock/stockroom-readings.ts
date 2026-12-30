import {
  formatDose,
  fromLocalInput,
  shiftDayKey,
  type Intake,
  type Medication,
} from "@/lib/domain";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import type { StockReading } from "./stock";

/** Compare the balance against its own last count plus deliveries. Cartons are
 * levels of fill, never an assumed package size or a count of physical boxes. */
export function crateFill(row: StockReading) {
  if (row.level === "recount") return null;
  const available = row.record.counted + row.record.received;
  if (available <= 0 || row.remaining <= 0) return 0;
  return Math.min(1, row.remaining / available);
}
export function stockAmount(quantity: number, med: Medication) {
  const form = getMedicationType(med.form);
  return `${formatDose(quantity)} ${quantity === 1 ? form.unit : form.units}`;
}

/** Rank by recorded entries, so a millilitre and a tablet never compete as
 * equivalent units. Show each quantity only alongside its own preparation. */
export function usageLedger(
  meds: readonly Medication[],
  entries: readonly Intake[],
  today: string,
  zone: string,
  days: 7 | 28,
) {
  const start = Date.parse(
    fromLocalInput(shiftDayKey(today, -days) + "T06:00", zone),
  );
  const end = Date.parse(fromLocalInput(today + "T06:00", zone));
  const library = new Map(meds.map((med) => [med.id, med]));
  const byMedication = new Map<
    string,
    { med: Medication; entries: number; quantity: number }
  >();
  for (const entry of entries) {
    const at = Date.parse(entry.takenAt);
    if (!(at >= start && at < end)) continue;
    const med = library.get(entry.medicationId);
    if (
      !med ||
      (entry.stockForm ?? entry.medicationForm ?? med.form) !== med.form ||
      (entry.comparisonBasis?.strengthMg ?? entry.strengthMg) !== med.strengthMg
    )
      continue;
    const line = byMedication.get(med.id) ?? { med, entries: 0, quantity: 0 };
    line.entries++;
    line.quantity += entry.quantity;
    byMedication.set(med.id, line);
  }
  return Array.from(byMedication.values()).sort(
    (a, b) =>
      b.entries - a.entries ||
      a.med.name.localeCompare(b.med.name) ||
      a.med.id.localeCompare(b.med.id),
  );
}
