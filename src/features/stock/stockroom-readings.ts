import {
  dayKey,
  formatDose,
  fromLocalInput,
  shiftDayKey,
  type Intake,
  type Medication,
} from "@/lib/domain";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import {
  MEDICATION_CATEGORIES,
  getMedicationCategories,
  getMedicationCategory,
} from "@/features/medications/lib/medication-categories";
import type { StockReading } from "./stock";

/** Physical cartons represent a rolling 30-day supply, independent of bin size. */
export function monthCoverage(row: StockReading) {
  const days = row.forecast.daysLeft;
  return days === null || row.level === "recount"
    ? null
    : Math.max(0, Math.min(1, days / 30));
}

/** Stable category pigments on the conveyor and on the corresponding shelf. */
export function cratePigment(med: Medication) {
  const category = getMedicationCategories(med)[0];
  const i = MEDICATION_CATEGORIES.findIndex((c) => c.value === category);
  return i < 0 ? 0 : (52 + i * 137.5) % 360;
}

/** The separate capacity gauge measures units against the recorded physical bin. */
export function crateFill(row: StockReading) {
  if (row.level === "recount") return null;
  const available =
    row.record.capacity ?? row.record.counted + row.record.received;
  if (available <= 0 || row.remaining <= 0) return 0;
  return Math.min(1, row.remaining / available);
}
/** Canonical category order also covers older medication flags. A preparation
 * sits on one line even when several of its classifications are searchable. */
export function productionLines(rows: readonly StockReading[]) {
  const lines = new Map<string, StockReading[]>();
  for (const row of rows) {
    const category = getMedicationCategories(row.med)[0];
    const name = category
      ? getMedicationCategory(category).label
      : "Uncategorized";
    const group = lines.get(name);
    if (group) group.push(row);
    else lines.set(name, [row]);
  }
  return [...lines].sort(
    ([a], [b]) =>
      Number(a === "Uncategorized") - Number(b === "Uncategorized") ||
      a.localeCompare(b),
  );
}
export function stockAmount(quantity: number, med: Medication) {
  const form = getMedicationType(med.form);
  return `${formatDose(quantity)} ${quantity === 1 ? form.unit : form.units}`;
}

/** Rank by recorded entries, so a millilitre and a tablet never compete as
 * equivalent units. Show each quantity only alongside its own preparation. */
export function usageReport(
  meds: readonly Medication[],
  entries: readonly Intake[],
  today: string,
  zone: string,
  days: 7 | 28,
) {
  const firstDay = shiftDayKey(today, -days);
  const activity = Array.from({ length: days }, (_, i) => ({
    day: shiftDayKey(firstDay, i),
    entries: 0,
  }));
  const daysByKey = new Map(activity.map((d) => [d.day, d]));
  const start = Date.parse(fromLocalInput(firstDay + "T06:00", zone));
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
    const date = daysByKey.get(dayKey(entry.takenAt, zone));
    if (date) date.entries++;
    line.entries++;
    line.quantity += entry.quantity;
    byMedication.set(med.id, line);
  }
  const ranked = Array.from(byMedication.values()).sort(
    (a, b) =>
      b.entries - a.entries ||
      a.med.name.localeCompare(b.med.name) ||
      a.med.id.localeCompare(b.med.id),
  );
  return { ranked, activity };
}
