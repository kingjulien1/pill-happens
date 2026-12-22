/**
 * Reconstruct a single Sleep Cycle night from the values actually read in its image.
 * Clock arithmetic uses local wall time, so inferred durations are estimates on
 * clock-change nights. Sleep Cycle prints rounded minutes; originals always win.
 *
 * The four chart bands partition the recording: Awake includes time spent falling
 * asleep. Never subtract latency a second time. Scores, sounds, personal ratings
 * and the time someone physically left bed need independent observations.
 */
import type { MorningSleepDraft } from "./morning-sleep";
import type { ReportKey, ReportValues } from "./sleep-cycle-report";

export const sleepStageKeys = [
  "lightMinutes",
  "dreamMinutes",
  "deepMinutes",
] as const;
export const sleepTargetMinutes = 630;
const bands = ["awakeMinutes", ...sleepStageKeys] as const;
const dayMinutes = 1440;
type Band = (typeof bands)[number];
type Clock = "lightsOut" | "fellAsleep" | "gotUp";
type Field = Exclude<keyof MorningSleepDraft, "importOrigins">;
const fieldOrigins = [
  "read",
  "calculated",
  "partial",
  "missing",
  "kept",
  "entered",
  "personal",
] as const;
export type FieldOrigin = (typeof fieldOrigins)[number];
export type ImportOrigins = Partial<Record<Field, FieldOrigin>>;
type Evidence = Partial<Record<Field, number>>;
type Rule = (evidence: Evidence) => number | undefined;
type DurationReadings = Partial<Record<Band, number | string | null>> & {
  lightsOut?: string | null;
  gotUp?: string | null;
  fallAsleepMinutes?: number | string | null;
};

const isClock = (key: Field): key is Clock | "outOfBed" =>
  key === "lightsOut" ||
  key === "fellAsleep" ||
  key === "gotUp" ||
  key === "outOfBed";

function clockMinute(raw?: string | null) {
  if (!raw || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(raw)) return;
  return Number(raw.slice(0, 2)) * 60 + Number(raw.slice(3));
}

function clockText(minutes: number) {
  return [Math.floor(minutes / 60), minutes % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

function elapsed(start?: number, end?: number) {
  if (start !== undefined && end !== undefined)
    return (end - start + dayMinutes) % dayMinutes;
}

/** Difference between local clocks, rolling midnight forward once. */
export function overnightMinutes(from?: string | null, to?: string | null) {
  return elapsed(clockMinute(from), clockMinute(to)) ?? null;
}

function readMinutes(raw: number | string | null | undefined) {
  if (raw == null || (typeof raw === "string" && !raw.trim())) return undefined;
  if (typeof raw === "string" && !/^\d+$/.test(raw.trim())) return NaN;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= dayMinutes ? n : NaN;
}

/** Sum observed stages. Null means none were supplied; NaN flags an invalid input or sum. */
export function recordedStageMinutes(readings: DurationReadings) {
  let total: number | null = null;
  for (const key of sleepStageKeys) {
    const n = readMinutes(readings[key]);
    if (n !== undefined) total = (total ?? 0) + n;
  }
  return total !== null && total > dayMinutes ? NaN : total;
}

/** Prefer a complete stage sum. With gaps, the recording interval less Awake can
 * independently supply the full total if it covers every observed stage. */
export function reportSleepTotal(readings: DurationReadings) {
  const stages = recordedStageMinutes(readings);
  if (
    Number.isNaN(stages) ||
    sleepStageKeys.every((key) => readMinutes(readings[key]) !== undefined)
  )
    return { minutes: stages, partial: false };
  const window = overnightMinutes(readings.lightsOut, readings.gotUp);
  const awake = readMinutes(readings.awakeMinutes);
  const latency = readMinutes(readings.fallAsleepMinutes) ?? 0;
  if (
    window &&
    awake !== undefined &&
    latency <= awake &&
    window - awake >= (stages ?? 0)
  )
    return { minutes: window - awake, partial: false };
  return { minutes: stages, partial: stages !== null };
}

function shift(
  clock: number | undefined,
  duration: number | undefined,
  direction = 1,
) {
  if (clock !== undefined && duration !== undefined && duration < dayMinutes)
    return (clock + direction * duration + dayMinutes) % dayMinutes;
}

function recordingLength(e: Evidence) {
  if (!bands.every((key) => e[key] !== undefined)) return;
  const sum = bands.reduce((total, key) => total + e[key]!, 0);
  return sum > 0 && sum < dayMinutes ? sum : undefined;
}

/** Reject conflicting independent reconstructions instead of choosing one arbitrarily. */
function consistent(...candidates: (number | undefined)[]) {
  const known = candidates.filter((n) => n !== undefined);
  return known.every((n) => n === known[0]) ? known[0] : undefined;
}

/** Solve one chart band by subtraction. Two or more missing bands are only
 * individually knowable when the remaining budget is exactly zero.
 * @param key Chart band to recover; Awake is the fourth, non-sleep band.
 * @returns A rule that leaves negative, ambiguous, or contradictory residuals blank.
 */
function missingBand(key: Band): Rule {
  return (e) => {
    const window = elapsed(e.lightsOut, e.gotUp);
    if (!window) return;
    let remainder = window;
    let unknown = 0;
    for (const other of bands) {
      if (other === key) continue;
      if (e[other] === undefined) unknown++;
      else remainder -= e[other];
    }
    const awake = key === "awakeMinutes" ? remainder : e.awakeMinutes;
    if (awake !== undefined && awake < (e.fallAsleepMinutes ?? 0)) return;
    if (remainder >= 0 && (!unknown || !remainder)) return remainder;
  };
}

const observationOnly: Rule = () => undefined;
const targetGap = (total: number) => Math.max(0, sleepTargetMinutes - total);
const durationParts = {
  sleepHours: (total: number) => Math.floor(total / 60),
  sleepMinutes: (total: number) => total % 60,
  extraSleepHours: (total: number) => Math.floor(targetGap(total) / 60),
  extraSleepMinutes: (total: number) => targetGap(total) % 60,
};
const totalFields = Object.keys(
  durationParts,
) as (keyof typeof durationParts)[];

/** One policy per input, checked exhaustively by TypeScript. Compound duration
 * controls share one underlying total. Personal responses and sensor readings
 * without an independent equation deliberately remain available for manual entry. */
const rules = {
  lightsOut: (e) =>
    consistent(
      shift(e.fellAsleep, e.fallAsleepMinutes, -1),
      shift(e.gotUp, recordingLength(e), -1),
    ),
  gotUp: (e) => shift(e.lightsOut, recordingLength(e)),
  fellAsleep: (e) => shift(e.lightsOut, e.fallAsleepMinutes),
  fallAsleepMinutes: (e) =>
    consistent(
      elapsed(e.lightsOut, e.fellAsleep),
      e.awakeMinutes === 0 ? 0 : undefined,
    ),
  lightMinutes: missingBand("lightMinutes"),
  dreamMinutes: missingBand("dreamMinutes"),
  deepMinutes: missingBand("deepMinutes"),
  awakeMinutes: missingBand("awakeMinutes"),
  reportScore: observationOnly,
  regularity: observationOnly,
  snoringMinutes: observationOnly,
  coughingRate: observationOnly,
  outOfBed: observationOnly,
  awakenings: observationOnly,
  dreamRecall: observationOnly,
  sleepiness: observationOnly,
  sleepDepth: observationOnly,
  restfulness: observationOnly,
  sleepQuality: observationOnly,
} satisfies Record<Exclude<Field, keyof typeof durationParts>, Rule>;

const readingKeys = Object.keys(rules) as (keyof typeof rules)[];
const fieldKeys = [...readingKeys, ...totalFields];
const personal = new Set<Field>([
  "dreamRecall",
  "sleepiness",
  "sleepDepth",
  "restfulness",
  "sleepQuality",
  "outOfBed",
  "awakenings",
]);
const totals = new Set<Field>(totalFields);
const hasValue = (value: string | number | undefined | null) =>
  value != null && value !== "";

/** Validate persisted provenance before trusting it in a draft or API payload. */
export function isImportOrigins(value: unknown): value is ImportOrigins {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.entries(value).every(
    ([key, origin]) =>
      fieldKeys.includes(key as Field) &&
      fieldOrigins.includes(origin as FieldOrigin),
  );
}

/** Resolve a fresh import against the opening form. Unread stages never leak
 * across images. Existing manual fields may be kept but cannot seed this night's equations.
 * @param opening The current morning form, including any previous import's provenance.
 * @param readings Normalized OCR values for this image; an absent key means unread.
 * @returns A new editable draft with a source for each displayed value.
 */
export function reconstructSleepReport(
  opening: MorningSleepDraft,
  readings: ReportValues,
): MorningSleepDraft {
  const draft = { ...opening };
  const origins: ImportOrigins = {};
  const replaceStages = sleepStageKeys.some(
    (key) => readings[key] !== undefined,
  );
  for (const key of fieldKeys) {
    const direct = readings[key as ReportKey];
    if (direct !== undefined) {
      Object.assign(draft, { [key]: direct });
      origins[key] = "read";
    } else {
      const wasImported = ["calculated", "partial", "read"].includes(
        opening.importOrigins?.[key] ?? "",
      );
      if (
        wasImported ||
        (sleepStageKeys.some((stage) => stage === key) && replaceStages)
      ) {
        if (
          key === "lightsOut" ||
          key === "gotUp" ||
          key === "awakeMinutes" ||
          key === "fallAsleepMinutes" ||
          totals.has(key)
        )
          Object.assign(draft, { [key]: "" });
        else delete draft[key];
      }
      origins[key] = hasValue(draft[key])
        ? "kept"
        : personal.has(key)
          ? "personal"
          : "missing";
    }
  }
  return resolve({ ...draft, importOrigins: origins });
}

/** Re-evaluate dependencies after one manual edit. A deliberately cleared
 * input stays blank. Previously inferred values are discarded before solving,
 * so none can feed back into its own source or survive a changed clock.
 * @param draft The form with the user's edit already applied.
 * @param key The field the user edited, including when its value is now empty.
 * @returns The updated draft or the original object for a form without an import.
 */
export function reviseSleepReading(
  draft: MorningSleepDraft,
  key: Field,
): MorningSleepDraft {
  if (!draft.importOrigins) return draft;
  return resolve({
    ...draft,
    importOrigins: { ...draft.importOrigins, [key]: "entered" },
  });
}

function resolve(draft: MorningSleepDraft): MorningSleepDraft {
  const origins = { ...draft.importOrigins };
  const evidence: Evidence = {};
  for (const key of fieldKeys) {
    const origin = origins[key];
    if (origin === "calculated" || origin === "partial") {
      Object.assign(draft, { [key]: "" });
      origins[key] = "missing";
    }
    if (origin !== "read" && origin !== "entered") continue;
    const raw = draft[key];
    if (!hasValue(raw)) continue;
    const n = isClock(key) ? clockMinute(String(raw)) : readMinutes(raw);
    if (n !== undefined && Number.isFinite(n)) evidence[key] = n;
  }

  // Every successful rule fills one previously unknown field, bounding the loop by field count.
  let added: boolean;
  do {
    added = false;
    for (const key of readingKeys) {
      if (origins[key] !== "missing") continue;
      const n = rules[key](evidence);
      if (n === undefined) continue;
      if (
        key === "fallAsleepMinutes" &&
        evidence.awakeMinutes !== undefined &&
        n > evidence.awakeMinutes
      )
        continue;
      if (
        key === "fellAsleep" &&
        (evidence.fallAsleepMinutes ?? 0) >
          Math.min(
            evidence.awakeMinutes ?? dayMinutes,
            elapsed(evidence.lightsOut, evidence.gotUp) ?? dayMinutes,
          )
      )
        continue;
      evidence[key] = n;
      Object.assign(draft, { [key]: isClock(key) ? clockText(n) : String(n) });
      origins[key] = "calculated";
      added = true;
    }
  } while (added);

  const { minutes, partial } = reportSleepTotal({
    ...Object.fromEntries(bands.map((key) => [key, evidence[key]])),
    fallAsleepMinutes: evidence.fallAsleepMinutes,
    lightsOut:
      evidence.lightsOut === undefined
        ? undefined
        : clockText(evidence.lightsOut),
    gotUp: evidence.gotUp === undefined ? undefined : clockText(evidence.gotUp),
  });
  if (minutes !== null && Number.isFinite(minutes)) {
    totalFields.forEach((key) => {
      draft[key] = String(durationParts[key](minutes));
      origins[key] = partial ? "partial" : "calculated";
    });
  }
  return { ...draft, importOrigins: origins };
}
