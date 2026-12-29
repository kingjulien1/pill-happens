import type { AppData, Intake, Medication } from "@/lib/domain";
import type { MedicationType } from "@/features/medications/lib/medication-types";

/** A physical count supersedes earlier logs. Restocks add units to the same
 * checkpoint, so correcting or undoing a later intake still reconciles. */
export type StockRecord = {
  medicationId: string;
  revision: string;
  countedAt: string;
  counted: number;
  received: number;
  lastDelivery?: { quantity: number; at: string };
  form: MedicationType;
  strengthMg: number;
  warnings: boolean;
  threshold: number;
  location: string;
  refillOn: string;
  expiresOn: string;
  note: string;
};

export function stockState(
  record: StockRecord,
  med: Medication,
  intakes: readonly Intake[],
  now: number,
) {
  const anchor = Date.parse(record.countedAt);
  const minute = Math.floor(anchor / 60_000);
  let logged = 0;
  let mixedPreparation = false;
  for (const entry of intakes) {
    if (entry.medicationId !== med.id) continue;
    const at = Date.parse(entry.takenAt);
    // Intake times entered through the form can have minute precision.
    const loggedInCountMinute =
      at % 60_000 === 0 &&
      Math.floor(at / 60_000) === minute &&
      Date.parse(entry.createdAt) > anchor;
    if (at <= now && (at > anchor || loggedInCountMinute)) {
      if (
        (entry.comparisonBasis?.strengthMg ?? entry.strengthMg) !==
          record.strengthMg ||
        (entry.stockForm && entry.stockForm !== record.form)
      )
        mixedPreparation = true;
      else logged += entry.quantity;
    }
  }
  const remaining = Number(
    (record.counted + record.received - logged).toFixed(8),
  );
  const recount =
    mixedPreparation ||
    record.form !== med.form ||
    record.strengthMg !== med.strengthMg;
  const level = recount
    ? "recount"
    : remaining <= 0
      ? "empty"
      : remaining <= record.threshold
        ? "low"
        : "ready";
  return { remaining, logged, level } as const;
}

type StockReading = ReturnType<typeof stockState> & {
  med: Medication;
  record: StockRecord;
};
const stockCache = new WeakMap<
  AppData,
  { since: number; until: number; rows: StockReading[] }
>();

/** Share one inventory pass per immutable journal snapshot. Future-dated records
 * invalidate the result at their timestamp, including after a device clock change. */
export function stockList(data: AppData, now: number) {
  const cached = stockCache.get(data);
  if (cached && now >= cached.since && now < cached.until) return cached.rows;
  const tracked = new Set(data.stock?.map((record) => record.medicationId));
  let until = Infinity;
  const meds = new Map(data.medications.map((med) => [med.id, med]));
  const byMed = new Map<string, Intake[]>();
  for (const entry of data.intakes) {
    if (!tracked.has(entry.medicationId)) continue;
    const at = Date.parse(entry.takenAt);
    if (at > now) until = Math.min(until, at);
    const group = byMed.get(entry.medicationId);
    if (group) group.push(entry);
    else byMed.set(entry.medicationId, [entry]);
  }
  const rows = (data.stock ?? []).flatMap((record) => {
    const med = meds.get(record.medicationId);
    return med && !med.archived
      ? [
          {
            med,
            record,
            ...stockState(record, med, byMed.get(med.id) ?? [], now),
          },
        ]
      : [];
  });
  stockCache.set(data, { since: now, until, rows });
  return rows;
}
