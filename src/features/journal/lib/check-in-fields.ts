import {
  dailyMoodById,
  type DailyCheckIn,
  type DailyCheckInPeriod,
} from "@/features/check-ins/lib/daily-check-in";
import {
  getMorningSleepSummary,
  MORNING_SLEEP_RATING_FIELDS,
} from "@/features/check-ins/sleep/lib/morning-sleep";
import {
  reportMetrics,
  sleepCycleMetrics,
} from "@/features/check-ins/sleep/lib/sleep-cycle-report";
import type { FieldOrigin } from "@/features/check-ins/sleep/lib/sleep-report-calculations";

export type CheckInField = {
  key: string;
  label: string;
  value: string;
  origin?: FieldOrigin;
};
export const periodTitle = {
  morning: "Morning check-in",
  evening: "Evening check-in",
};
const ratingLabels = {
  dreamRecall: "Dream recall",
  sleepiness: "Sleepiness",
  sleepDepth: "Sleep depth",
  restfulness: "Restfulness",
  sleepQuality: "Sleep quality",
};
export function fieldHref(
  day: string,
  period: DailyCheckInPeriod,
  key: string,
) {
  return `/journal/${day}?checkIn=${period}&field=${key}`;
}
// Stored reminder lines have no IDs. Use content identity so reordering or
// deleting an item cannot silently point an old reference at another sentence.
function lineKey(text: string) {
  let a = 5381,
    b = 2166136261;
  for (const char of text) {
    const n = char.codePointAt(0)!;
    a = Math.imul(a, 33) ^ n;
    b = Math.imul(b ^ n, 16777619);
  }
  return (a >>> 0).toString(36) + "-" + (b >>> 0).toString(36);
}

export function checkInFields(record?: DailyCheckIn): CheckInField[] {
  if (!record) return [];
  const fields: CheckInField[] = [];
  const add = (
    key: string,
    label: string,
    v: number | string | null | undefined,
    unit = "",
    origin?: FieldOrigin,
  ) => {
    if (v !== undefined && v !== null && v !== "")
      fields.push({ key, label, value: String(v) + unit, origin });
  };
  const sleep = record.period === "morning" ? record.morningSleep : null;
  if (sleep) {
    for (const [key, label] of [
      ["lightsOut", "Went to bed"],
      ["fellAsleep", "Fell asleep"],
      ["gotUp", "Woke up"],
      ["outOfBed", "Out of bed"],
    ] as const)
      add(key, label, sleep[key], "", sleep.importOrigins?.[key]);
    for (const [key, label, origin] of [
      ["totalSleepMinutes", "Time asleep", "sleepHours"],
      ["extraSleepMinutes", "More sleep wanted", "extraSleepHours"],
      ["fallAsleepMinutes", "Time to fall asleep", "fallAsleepMinutes"],
      ["awakeMinutes", "Time awake", "awakeMinutes"],
      ["awakenings", "Awakenings", "awakenings"],
    ] as const)
      add(
        key,
        label,
        sleep[key],
        key === "awakenings" ? "" : " min",
        sleep.importOrigins?.[origin],
      );
    const { timeInBedMinutes, sleepEfficiency } = getMorningSleepSummary(sleep);
    add(
      "timeInBedMinutes",
      "Time in bed",
      timeInBedMinutes,
      " min",
      "calculated",
    );
    add(
      "sleepEfficiency",
      "Sleep efficiency",
      sleepEfficiency === null ? null : Math.round(sleepEfficiency),
      "%",
      "calculated",
    );
    for (const key of MORNING_SLEEP_RATING_FIELDS)
      add(
        key,
        ratingLabels[key],
        sleep[key],
        " / 10",
        sleep.importOrigins?.[key],
      );
    for (const key of reportMetrics) {
      const reading =
        key === "snoringMinutes" || key === "coughingRate"
          ? (sleep.nightSounds?.[key] ?? sleep[key])
          : sleep[key];
      add(
        key,
        sleepCycleMetrics[key].label,
        reading,
        " " + sleepCycleMetrics[key].unit,
        sleep.importOrigins?.[key],
      );
    }
  }
  if (sleep?.totalSleepMinutes == null)
    add("sleepHours", "Sleep duration", record.sleepHours, " h");
  for (const mood of new Set(record.moods))
    add("feeling-" + mood, "Feeling", dailyMoodById(mood)?.label ?? mood);
  add("energy", "Energy", record.energy, ` / ${record.energyScale ?? 5}`);
  add("stress", "Stress", record.stress, ` / ${record.stressScale ?? 5}`);
  add("mentalEffort", "Mental effort", record.mentalEffort, " / 10");
  add("physicalEffort", "Physical effort", record.physicalEffort, " / 10");
  add("bedtime", "Planned bedtime", record.bedtime);
  const seen = new Map<string, number>();
  for (const line of record.helped
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean)) {
    const id = lineKey(line),
      n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    add(`repeat-${id}-${n}`, "Worth a repeat", line);
  }
  return fields;
}
