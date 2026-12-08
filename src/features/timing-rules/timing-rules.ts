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
};
export type TimingWindow = {
  rule: TimingRule;
  entry: Intake;
  at: number;
  clears: number;
};
type Series = { rule: TimingRule; entries: { entry: Intake; at: number }[] };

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

export function intervalText(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && hours + "h", (rest || !hours) && rest + "m"]
    .filter(Boolean)
    .join(" ");
}

/** Sorted once per journal snapshot. Every rule shares a clock across all its matching medications. */
export function timingIndex(data: AppData, excludeId?: string) {
  const series = new Map<string, Series>();
  for (const rule of data.timingRules ?? [])
    series.set(rule.scope + ":" + rule.target, { rule, entries: [] });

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
      matches.set(
        medication.id,
        keys.flatMap((key) => series.get(key) ?? []),
      );
    }
  }
  function forMedication(id: string, form?: MedicationType) {
    return (
      matches.get(id) ??
      [series.get("medication:" + id), series.get("type:" + form)].filter(
        (item): item is Series => !!item,
      )
    );
  }
  if (series.size) {
    for (const entry of data.intakes) {
      if (entry.id === excludeId) continue;
      const matching = forMedication(entry.medicationId, entry.medicationForm);
      if (!matching.length) continue;
      const at = Date.parse(entry.takenAt);
      if (Number.isFinite(at))
        for (const item of matching) item.entries.push({ entry, at });
    }
  }
  for (const item of series.values())
    item.entries.sort(
      (a, b) => a.at - b.at || a.entry.id.localeCompare(b.entry.id),
    );
  return { series, forMedication };
}

export function latestWindow(series?: Series): TimingWindow | undefined {
  const latest = series?.entries.at(-1);
  if (!latest || !series) return;
  return {
    ...latest,
    rule: series.rule,
    clears: latest.at + series.rule.minutes * 60_000,
  };
}

export function timingBadges(index: ReturnType<typeof timingIndex>) {
  const badges = new Map<string, TimingWindow>();
  for (const series of index.series.values()) {
    const latest = latestWindow(series);
    if (!latest || badges.has(latest.entry.id)) continue;
    // This card anchors at least one rule. Another medication can extend
    // a shared interval, so "Cleared" must account for that later entry too.
    let governing = latest;
    for (const match of index.forMedication(
      latest.entry.medicationId,
      latest.entry.medicationForm,
    )) {
      const window = latestWindow(match);
      if (window && window.clears > governing.clears) governing = window;
    }
    badges.set(latest.entry.id, governing);
  }
  return badges;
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

export function assessTiming(series: Series[], at: number) {
  let prior: TimingWindow | undefined;
  let next: TimingWindow | undefined;
  const conflicts: string[] = [];
  if (Number.isFinite(at))
    for (const { rule, entries } of series) {
      let lo = 0,
        hi = entries.length;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (entries[mid].at <= at) lo = mid + 1;
        else hi = mid;
      }
      const before = entries[lo - 1],
        after = entries[lo];
      const interval = rule.minutes * 60_000;
      // Identify the interval the user saw. Recheck inside the write so a new
      // matching log or a changed rule requires its own acknowledgement.
      for (const [side, neighbor] of [
        ["prior", before],
        ["next", after],
      ] as const) {
        if (neighbor && Math.abs(neighbor.at - at) < interval)
          conflicts.push(
            JSON.stringify([
              rule.id,
              rule.scope,
              rule.target,
              rule.minutes,
              side,
              neighbor.entry.id,
              neighbor.at,
              entries.length,
            ]),
          );
      }
      if (before && before.at + interval > (prior?.clears ?? -Infinity))
        prior = { ...before, rule, clears: before.at + interval };
      // A backfill must also leave the required gap before the next matching record.
      if (
        after &&
        after.at - at < interval &&
        after.at - interval <
          (next ? next.at - next.rule.minutes * 60_000 : Infinity)
      )
        next = { ...after, rule, clears: after.at + interval };
    }
  return {
    prior,
    next,
    conflicts,
    blocked: conflicts.length > 0,
  };
}

export function timingConflictsAcknowledged(
  conflicts: string[],
  acknowledged?: string[],
) {
  return conflicts.every((conflict) => acknowledged?.includes(conflict));
}
