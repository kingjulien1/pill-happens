import {
  dayIntakes,
  fromLocalInput,
  shiftDayKey,
  toLocalInput,
  type AppData,
  type Medication,
} from "@/lib/domain";

/** Times from midnight to 05:59 belong to the night at the end of this tracking day. */
export function medicationReminderSchedule(
  medications: readonly Medication[],
  day: string,
  timezone: string,
) {
  return medications
    .flatMap((medication) => {
      if (medication.archived || !medication.reminderTime) return [];
      const time = medication.reminderTime;
      const local = (time < "06:00" ? shiftDayKey(day, 1) : day) + "T" + time;
      let instant: number | null = null;
      try {
        instant = Date.parse(fromLocalInput(local, timezone));
      } catch {
        // A skipped spring-forward minute becomes due as soon as the clock jumps past it.
      }
      return [{ medication, local, instant }];
    })
    .sort(
      (a, b) =>
        a.local.localeCompare(b.local) ||
        a.medication.name.localeCompare(b.medication.name),
    );
}

export function pendingIntakeReminders(
  data: AppData,
  day: string,
  now: Date,
  schedule: ReturnType<typeof medicationReminderSchedule>,
) {
  if (!schedule.length) return [];
  const logged = new Set(
    dayIntakes(data, day).map((entry) => entry.medicationId),
  );
  const local = toLocalInput(now, data.settings.timezone);
  return schedule.filter(
    ({ medication, instant, local: cutoff }) =>
      !logged.has(medication.id) &&
      (instant === null ? local >= cutoff : now.getTime() >= instant),
  );
}

export function reminderDraftKey(medicationId: string, day: string) {
  return `intake:reminder:${day}:${medicationId}`;
}
