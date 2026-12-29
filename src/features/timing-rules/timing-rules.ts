import { basisFor, captureBasis, referenceRange, type ComparisonBasis } from "@/features/comparisons/comparison";
import { advanceLockTime, type LockTimes } from "./calculation/lock-time";
import type { AppData, Intake, Medication } from "@/lib/domain";
import {
  getMedicationCategories,
  MEDICATION_CATEGORIES,
} from "@/features/medications/lib/medication-categories";
import {
  MEDICATION_TYPES,
  type MedicationType,
} from "@/features/medications/lib/medication-types";

export const timingScopes = {
  medication: "Medication",
  type: "Medication type",
  category: "Medication category",
} as const;
export type TimingScope = keyof typeof timingScopes;
export type TimingRule = {
  id: string;
  scope: TimingScope;
  target: string;
  minutes: number;
  /** Optional per-intake trigger for a fixed journal reminder, in estimated oral diazepam mg. */
  diazepamThresholdMg?: number;
};
export type TimingWindow = LockTimes & {
  rule: TimingRule;
  entry: Intake;
};
type Series = { rule: TimingRule; entries: TimingWindow[] };

export function ruleLabel(
  rule: Pick<TimingRule, "scope" | "target">,
  medications: Medication[],
) {
  if (rule.scope === "medication")
    return (
      medications.find((m) => m.id === rule.target)?.name ??
      "Removed medication"
    );
  const choices =
    rule.scope === "category" ? MEDICATION_CATEGORIES : MEDICATION_TYPES;
  return (
    choices.find((item) => item.value === rule.target)?.label ?? rule.target
  );
}

/** In intake dialogs a category identifies the whole group of matching medications. */
export function intakeRuleLabel(rule: Pick<TimingRule, "scope" | "target">, medications: Medication[]) {
  return rule.scope === "category" && rule.target === "benzodiazepine"
    ? "Benzodiazepines"
    : ruleLabel(rule, medications);
}

export function intervalText(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && hours + "h", (rest || !hours) && rest + "m"]
    .filter(Boolean)
    .join(" ");
}

type DoseEstimate = { low: number; high: number } | null;
export function benzoEstimate(basis: ComparisonBasis, quantity: number, route?: string) {
  return referenceRange(basis, "benzodiazepine", quantity, route);
}
/** Crossing the threshold starts the chosen interval. Unknown doses prompt the same
 * review. Equivalence is never used to estimate drug clearance or safe dosing time. */
function advanceRule(previous: LockTimes | undefined, at: number, rule: TimingRule, quantity: number, estimate?: DoseEstimate) {
  if (rule.diazepamThresholdMg === undefined) return advanceLockTime(previous, at, rule.minutes, quantity);
  const triggered = !estimate || estimate.high >= rule.diazepamThresholdMg * (1 - 1e-10);
  const clears = Math.max(previous?.clears ?? at, at + (triggered ? rule.minutes * 60_000 : 0));
  return { at, clears, uncappedClears: clears };
}

/** Sorted once per journal snapshot. Every rule shares a clock across all its matching medications. */
export function timingIndex(data: AppData, excludeId?: string) {
  const series = new Map<string, Series>();
  for (const rule of data.timingRules ?? [])
    series.set(rule.scope + ":" + rule.target, { rule, entries: [] });

  const meds = new Map(data.medications.map(med => [med.id, med]));
  const thresholdSeries = series.get("category:benzodiazepine");
  const equivalent = thresholdSeries?.rule.diazepamThresholdMg !== undefined ? thresholdSeries : undefined;
  const matches = new Map<string, Series[]>();
  if (series.size) {
    for (const medication of data.medications) {
      const keys = [
        "medication:" + medication.id,
        "type:" + medication.form,
        ...getMedicationCategories(medication).map(
          (category) => "category:" + category,
        ),
      ];
      if (equivalent && captureBasis(medication).groups.includes("benzodiazepine") && !keys.includes("category:benzodiazepine")) keys.push("category:benzodiazepine");
      matches.set(
        medication.id,
        keys.flatMap((key) => series.get(key) ?? []),
      );
    }
  }
  function forMedication(id: string, form?: MedicationType, basis?: ComparisonBasis) {
    const applicable = (
      matches.get(id) ??
      [series.get("medication:" + id), series.get("type:" + form)].filter(
        (item): item is Series => !!item,
      )
    );
    if (!equivalent || !basis) return applicable;
    const belongs = basis.groups.includes("benzodiazepine");
    if (belongs === applicable.includes(equivalent)) return applicable;
    return belongs ? [...applicable, equivalent] : applicable.filter(item => item !== equivalent);
  }
  if (series.size) {
    for (const entry of data.intakes) {
      if (entry.id === excludeId) continue;
      const matching = forMedication(entry.medicationId, entry.medicationForm, equivalent ? basisFor(entry, meds.get(entry.medicationId)) : undefined);
      if (!matching.length) continue;
      const at = Date.parse(entry.takenAt);
      if (Number.isFinite(at))
        for (const item of matching)
          item.entries.push({
            entry,
            rule: item.rule,
            at,
            clears: at,
            uncappedClears: at,
          });
    }
  }
  for (const item of series.values()) {
    item.entries.sort(
      (a, b) => a.at - b.at || a.entry.id.localeCompare(b.entry.id),
    );
    let previous: TimingWindow | undefined;
    for (const window of item.entries) {
      Object.assign(
        window,
        advanceRule(previous, window.at, item.rule, window.entry.quantity, item === equivalent
          ? benzoEstimate(basisFor(window.entry, meds.get(window.entry.medicationId)), window.entry.quantity, window.entry.route) : undefined),
      );
      previous = window;
    }
  }
  return { series, forMedication, forEntry: (entry: Intake) => forMedication(entry.medicationId, entry.medicationForm, equivalent ? basisFor(entry, meds.get(entry.medicationId)) : undefined) };
}

export function latestWindow(series?: Series): TimingWindow | undefined {
  return series?.entries.at(-1);
}

/** First entry strictly after the requested instant, including when several logs share a timestamp. */
export function afterInstant(entries: readonly { at: number }[], at: number) {
  let lo = 0,
    hi = entries.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (entries[mid].at <= at) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Show the shared clock on matching logs within the remaining interval of the
 * latest matching Time Taken. Hide the badge when its governing interval expires.
 * A later expiry wins where independently calculated scopes overlap.
 * @param now Current epoch time in milliseconds.
 * @returns A snapshot and the earliest instant at which it may change without a
 * journal edit. Infinity means there are no remaining deadlines or future logs.
 */
export function timingBadgeSchedule(
  index: ReturnType<typeof timingIndex>,
  now: number,
) {
  const badges = new Map<string, TimingWindow>();
  let nextChange = Infinity;
  const eligible = new Map<string, Intake>();
  const current = new Map<Series, TimingWindow>();
  for (const series of index.series.values()) {
    const { entries } = series;
    const end = afterInstant(entries, now);
    nextChange = Math.min(nextChange, entries[end]?.at ?? Infinity);
    const latest = entries[end - 1];
    if (!latest) continue;
    current.set(series, latest);
    if (latest.clears > now) nextChange = Math.min(nextChange, latest.clears);
    const earliest = latest.at - Math.max(0, latest.clears - now);
    for (let i = end - 1; i >= 0 && entries[i].at >= earliest; i--) {
      // The window includes its left edge. An older card leaves one millisecond later.
      if (entries[i].at < latest.at) {
        nextChange = Math.min(
          nextChange,
          latest.clears - (latest.at - entries[i].at) + 1,
        );
      }
      const entry = entries[i].entry;
      eligible.set(entry.id, entry);
    }
  }
  // Eligibility in one scope makes the card visible. Consult every applicable
  // scope before painting it: another medication may have extended a shared rule.
  for (const entry of eligible.values()) {
    let governing: TimingWindow | undefined;
    for (const series of index.forEntry(entry)) {
      const window = current.get(series);
      if (window && window.clears > (governing?.clears ?? -Infinity))
        governing = window;
    }
    if (governing && governing.clears > now) badges.set(entry.id, governing);
  }
  return { badges, nextChange };
}

/** Read a point-in-time snapshot when the caller does not need to schedule updates. */
export function timingBadges(index: ReturnType<typeof timingIndex>, now: number) {
  return timingBadgeSchedule(index, now).badges;
}

export function sameIntakeTiming(
  original: Intake | undefined,
  medicationId: string,
  at: number,
) {
  return (
    !!original &&
    original.medicationId === medicationId &&
    Date.parse(original.takenAt) === at
  );
}

export type LockPreview = {
  rule: TimingRule;
  at: number;
  clears: number;
  prior?: TimingWindow;
  next?: TimingWindow;
};

export function assessTiming(series: Series[], at: number, quantity = 1, estimate?: DoseEstimate) {
  let prior: TimingWindow | undefined;
  let next: TimingWindow | undefined;
  let nextOverlap = 0;
  let projection: LockPreview | undefined;
  let priorPreview: LockPreview | undefined;
  let nextPreview: LockPreview | undefined;
  const conflicts: string[] = [];
  if (Number.isFinite(at))
    for (const { rule, entries } of series) {
      const i = afterInstant(entries, at);
      const before = entries[i - 1],
        after = entries[i];
      const proposed = advanceRule(before, at, rule, quantity, estimate);
      // Show the longest capped lock this entry would create, even on a first log.
      if (proposed.clears > at && (!projection || proposed.clears > projection.clears))
        projection = { rule, at, clears: proposed.clears, prior: before };
      // Identify the interval the user saw. Recheck inside the write so a new
      // matching log or a changed rule requires its own acknowledgement.
      for (const [side, neighbor] of [
        ["prior", before],
        ["next", after],
      ] as const) {
        if (
          neighbor &&
          (side === "prior"
            ? at < neighbor.clears
            : proposed.clears > neighbor.at)
        )
          conflicts.push(
            JSON.stringify([
              rule.id,
              rule.scope,
              rule.target,
              rule.minutes,
              rule.diazepamThresholdMg,
              rule.diazepamThresholdMg ? [estimate?.low, estimate?.high] : null,
              side,
              neighbor.entry.id,
              neighbor.at,
              neighbor.clears,
              quantity,
              entries.length,
            ]),
          );
      }
      if (before && before.clears > (prior?.clears ?? -Infinity)) {
        prior = before;
        priorPreview = { rule, at, clears: proposed.clears, prior: before };
      }
      // A backfill contributes its own quantity before the later record.
      if (
        after &&
        proposed.clears > after.at &&
        proposed.clears - after.at > nextOverlap
      ) {
        next = after;
        nextPreview = {
          rule,
          at,
          clears: proposed.clears,
          prior: before,
          next: after,
        };
        nextOverlap = proposed.clears - after.at;
      }
    }
  return {
    prior,
    next,
    conflicts,
    blocked: conflicts.length > 0,
    projection,
    preview: conflicts.length ? (nextPreview ?? priorPreview) : undefined,
  };
}

export function timingConflictsAcknowledged(
  conflicts: string[],
  acknowledged?: string[],
) {
  return conflicts.every((conflict) => acknowledged?.includes(conflict));
}
