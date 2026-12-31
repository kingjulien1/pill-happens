import {
  dayKey,
  formatDose,
  fromLocalInput,
  shiftDayKey,
  type AppData,
  type Intake,
  type Medication,
} from "@/lib/domain";
import type { MedicationType } from "@/features/medications/lib/medication-types";

export const stockPriorities = ["standard", "high", "low"] as const;
export type StockPriority = (typeof stockPriorities)[number];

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
  priority?: StockPriority;
  leadDays?: number;
  /** Optional physical bin capacity in the same units as the count. */
  capacity?: number | null;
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

/** Use complete local 06:00 days. The first matching log starts observation;
 * missed logging days thereafter count as zero. Today's partial day affects
 * the balance immediately, but enters the trailing rate only once complete. */
export function stockForecast(
  med: Medication,
  intakes: readonly Intake[],
  today: string,
  zone: string,
  remaining?: number,
) {
  const lower = shiftDayKey(today, -28);
  // Older history only establishes a full observation window. One day's UTC
  // margin covers local offsets and the 06:00 boundary without formatting
  // every historical timestamp through Intl on the mobile main thread.
  const definitelyOlder = Date.parse(lower) - 86_400_000;
  let first = today;
  let quantity = 0;
  const loggedDays = new Set<string>();
  for (const entry of intakes) {
    if (
      entry.medicationId !== med.id ||
      (entry.stockForm ?? entry.medicationForm ?? med.form) !== med.form ||
      (entry.comparisonBasis?.strengthMg ?? entry.strengthMg) !== med.strengthMg
    )
      continue;
    if (Date.parse(entry.takenAt) < definitelyOlder) {
      first = lower;
      continue;
    }
    const day = dayKey(entry.takenAt, zone);
    if (day >= today) continue;
    if (day < first) first = day < lower ? lower : day;
    if (day >= lower) {
      quantity += entry.quantity;
      loggedDays.add(day);
    }
  }
  // Day keys are calendar dates. DST changes never shorten the denominator.
  const observed = (Date.parse(today) - Date.parse(first)) / 86_400_000;
  const average = observed ? quantity / observed : null;
  const daysLeft =
    remaining === undefined
      ? null
      : remaining <= 0
        ? 0
        : average && observed >= 3 && loggedDays.size >= 2
          ? remaining / average
          : null;
  return { observed, average, daysLeft, loggedDays: loggedDays.size };
}

export function dailyUsageText(average: number | null, units: string) {
  if (average === null) return "No completed days";
  const rounded =
    average > 0 && average < 0.01
      ? "<0.01"
      : formatDose(Number(average.toFixed(2)));
  return rounded + " " + units + "/day";
}

export function runwayText(days: number | null) {
  if (days === null) return "Gathering history";
  if (days === 0) return "No stock left";
  if (days < 1) return "Less than a day";
  if (days > 365) return "Over a year";
  const rounded = Math.round(days);
  return "About " + rounded + (rounded === 1 ? " day" : " days");
}

export type StockReading = ReturnType<typeof stockState> & {
  med: Medication;
  record: StockRecord;
  forecast: ReturnType<typeof stockForecast>;
  belowLead: boolean;
};

function stockReading(
  record: StockRecord,
  med: Medication,
  entries: readonly Intake[],
  now: number,
  today: string,
  zone: string,
): StockReading {
  const balance = stockState(record, med, entries, now);
  const forecast = stockForecast(
    med,
    entries,
    today,
    zone,
    balance.level === "recount" ? undefined : balance.remaining,
  );
  const leadDays = record.leadDays ?? 0;
  const belowLead =
    forecast.daysLeft !== null && leadDays > 0 && forecast.daysLeft <= leadDays;
  return {
    record,
    med,
    ...balance,
    forecast,
    belowLead,
    level: balance.level === "ready" && belowLead ? "low" : balance.level,
  };
}

/** Use completed days of supply for the lead-day comparison. A fractional
 * shortfall is urgent immediately, while exactly twice the lead is still a watch. */
export function stockWarningBand(row: StockReading) {
  if (row.level === "recount" || row.level === "empty") return row.level;
  const lead = row.record.leadDays ?? 0;
  const days = row.forecast.daysLeft;
  if (row.remaining <= row.record.threshold || (days !== null && days < lead))
    return "level-1";
  if (lead > 0 && days !== null && days <= 2 * lead)
    return Math.floor(days) === lead ? "level-2" : "level-3";
  return null;
}

export function isStockWarning(row: StockReading) {
  return (
    row.record.warnings && !row.med.archived && stockWarningBand(row) !== null
  );
}

export function stockWarningTitle(row: StockReading) {
  const band = stockWarningBand(row);
  if (band === "recount") return "Recount needed";
  if (band === "empty") return "Out of stock";
  if (!band) return "Stock on hand";
  const label = {
    "level-1": "Level 1 · Low stock",
    "level-2": "Level 2 · Refill due",
    "level-3": "Level 3 · Refill watch",
  }[band];
  if (
    row.forecast.daysLeft === null ||
    !row.record.leadDays ||
    row.forecast.daysLeft > 2 * row.record.leadDays
  )
    return label;
  return (
    label +
    " · " +
    runwayText(row.forecast.daysLeft) +
    " left · " +
    row.record.leadDays +
    "-day refill lead"
  );
}

const stockCache = new WeakMap<
  AppData,
  { since: number; until: number; rows: StockReading[]; active: StockReading[] }
>();

/** Share one inventory pass per immutable journal snapshot. Future-dated records
 * invalidate the result at their timestamp, including after a device clock change. */
export function stockList(data: AppData, now: number, includeBenched = false) {
  const cached = stockCache.get(data);
  if (cached && now >= cached.since && now < cached.until)
    return includeBenched ? cached.rows : cached.active;
  const tracked = new Set(data.stock?.map((record) => record.medicationId));
  const zone = data.settings.timezone;
  const today = dayKey(new Date(now), zone);
  let until = Date.parse(
    fromLocalInput(shiftDayKey(today, 1) + "T06:00", zone),
  );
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
    return med
      ? [stockReading(record, med, byMed.get(med.id) ?? [], now, today, zone)]
      : [];
  });
  const active = rows.filter((row) => !row.med.archived);
  stockCache.set(data, { since: now, until, rows, active });
  return includeBenched ? rows : active;
}
