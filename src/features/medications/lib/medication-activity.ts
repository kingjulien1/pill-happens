import {
  dayKey,
  addIntakeDose,
  shiftDayKey,
  toLocalInput,
  type Intake,
} from "@/lib/domain";

type ActivityDay = {
  count: number;
  mg: number | null;
  timeBands: number[];
  byMedication: Map<string, number>;
};

/** Totals in mg only have a common subject on an individual medication page. */
export function indexMedicationActivity(
  intakes: readonly Intake[],
  timezone: string,
  medicationId?: string,
) {
  const days = new Map<string, ActivityDay>();
  for (const intake of intakes) {
    if (
      (medicationId !== undefined && intake.medicationId !== medicationId) ||
      !Number.isFinite(Date.parse(intake.takenAt))
    )
      continue;
    const day = dayKey(intake.takenAt, timezone);
    const bucket = days.get(day) ?? {
      count: 0,
      mg: medicationId === undefined ? null : 0,
      timeBands: [0, 0, 0, 0],
      byMedication: new Map<string, number>(),
    };
    bucket.count++;
    if (bucket.mg !== null) bucket.mg = addIntakeDose(bucket.mg, intake);
    else
      bucket.byMedication.set(
        intake.medicationId,
        (bucket.byMedication.get(intake.medicationId) ?? 0) + 1,
      );
    const hour = Number(toLocalInput(intake.takenAt, timezone).slice(11, 13));
    bucket.timeBands[Math.floor(((hour + 18) % 24) / 6)]++;
    days.set(day, bucket);
  }
  return days;
}

export function medicationActivityWindow(
  index: ReturnType<typeof indexMedicationActivity>,
  end: string,
  length: number,
) {
  const days = [];
  const timeBands = [0, 0, 0, 0];
  const byMedication = new Map<string, number>();
  let loggedMg: number | null = null;
  let count = 0,
    loggedDays = 0,
    priorCount = 0;
  for (let offset = 1 - length; offset <= 0; offset++) {
    const day = shiftDayKey(end, offset);
    const value = index.get(day);
    if (value) {
      count += value.count;
      loggedDays++;
      if (value.mg !== null)
        loggedMg = Number(((loggedMg ?? 0) + value.mg).toFixed(8));
      for (const [id, n] of value.byMedication)
        byMedication.set(id, (byMedication.get(id) ?? 0) + n);
      value.timeBands.forEach((n, i) => {
        timeBands[i] += n;
      });
    }
    priorCount += index.get(shiftDayKey(day, -length))?.count ?? 0;
    days.push({ day, count: value?.count ?? 0, mg: value?.mg ?? null });
  }
  return {
    days,
    count,
    loggedDays,
    priorCount,
    timeBands,
    loggedMg,
    byMedication,
  };
}
