import { goalLimit, goalUnit, type GoalMaximum } from "@/features/goals/lib/goal-target";
import type { Goal, Intake, Medication } from "@/lib/domain";
import type { DailyCheckIn, DailyCheckInPeriod } from "@/features/check-ins/lib/daily-check-in";
import { getMedicationCategories } from "@/features/medications/lib/medication-categories";
import type { MedicationCategory } from "@/features/medications/lib/medication-categories";
import type { MedicationType } from "@/features/medications/lib/medication-types";
import type { IntakeRoute } from "@/features/intakes/lib/intake-routes";
import { reflectionStats } from "@/features/journal/lib/reflection-writing";
import { EVENING_EFFORT_RATINGS, type EveningEffort } from "@/features/check-ins/lib/check-in-rating";
import { formatDose } from "@/lib/domain";

/** Immutable, serializable presentation data; never carries Undo tokens or callbacks. */
export type NotificationMedicationSnapshot = {
  name: string;
  activeIngredient?: string;
  strengthMg: number;
  defaultQuantity: number;
  decimalPrecision?: number;
  reminderTime?: string | null;
  form: MedicationType;
  color: Medication["color"];
  icon?: string;
  iconRotation?: number;
  archived: boolean;
  categories: MedicationCategory[];
};

/** Local medication keys link the receipt rows without persisting journal IDs or notes. */
export type ReceiptEntry = Pick<Intake, "medicationId" | "medicationName" | "quantity" | "strengthMg" | "medicationForm" | "route" | "takenAt"> & { lockedUntil?: number };
export type SavedIntakeReview = {
  benzo?: import("@/features/comparisons/comparison").BenzoReceipt;
  entries: ReceiptEntry[];
  medications: (NotificationMedicationSnapshot & { id: string })[];
  shared: boolean;
};

export type MorningReceiptSleep = {
  lightsOut?: string; gotUp?: string;
  lightMinutes?: number; dreamMinutes?: number; deepMinutes?: number;
  awakeMinutes?: number; awakenings?: number; reportScore?: number;
  partial?: boolean;
};

export type NotificationPreviewRecord =
  | {
      kind: "intake";
      name: string;
      quantity: number;
      strengthMg: number;
      form?: MedicationType;
      review?: SavedIntakeReview;
      lockedUntil?: number;
      lockLabel?: string;
      dayTotal?: { count: number; totalMg: number };
      takenAt: string;
      timeZone: string;
      route?: IntakeRoute;
      medication?: NotificationMedicationSnapshot;
    }
  | { kind: "medication"; medication: NotificationMedicationSnapshot }
  | (EveningEffort & {
      kind: "check-in";
      day: string;
      period: DailyCheckInPeriod;
      words: number;
      moods: DailyCheckIn["moods"];
      energy: number | null;
      energyScale: number;
      stress: number | null;
      stressScale: number;
      sleepHours: number | null;
      sleep?: MorningReceiptSleep;
      bedtime?: string | null;
    })
  | (GoalMaximum & {
      kind: "goal";
      medication?: NotificationMedicationSnapshot;
      category?: MedicationCategory;
      startsOn: string;
      endsOn: string | null;
    })
  | { kind: "timezone"; timeZone: string };

/** Edits compare actual snapshots; additions/removals have just one side. */
export type NotificationChangePreview = {
  before?: NotificationPreviewRecord;
  after?: NotificationPreviewRecord;
  /** Compare confirmed medication IDs without persisting those identifiers. */
  medicationChanged?: boolean;
  goalNoteChanged?: boolean;
};

/** Describe only differences carried by the confirmed, display-only snapshots. */
export function notificationChangeSummary(
  preview: NotificationChangePreview,
): string {
  const { before, after } = preview;
  const record = after ?? before;
  if (!record) return "";
  const label = {
    intake: "Intake",
    medication: "Medication",
    "check-in": "Check-in",
    goal: "Goal",
    timezone: "Timezone",
  }[record.kind];
  if (!after) return `${label} removed from your journal.`;
  if (!before) {
    if (after.kind === "intake")
      return `${formatDose(after.quantity * after.strengthMg)} mg recorded for ${after.name}.`;
    return `${label} saved in your journal.`;
  }
  const changes: string[] = [];
  const changed = (condition: boolean, field: string) => {
    if (condition) changes.push(field);
  };
  if (before.kind === "intake" && after.kind === "intake") {
    const oldDose = before.quantity * before.strengthMg;
    const newDose = after.quantity * after.strengthMg;
    changed(before.quantity !== after.quantity, "quantity");
    changed(before.strengthMg !== after.strengthMg, "strength");
    changed(before.name !== after.name, "medication");
    changed(before.form !== after.form, "medication type");
    changed(
      Date.parse(before.takenAt) !== Date.parse(after.takenAt),
      "time taken",
    );
    changed(before.route !== after.route, "intake method");
    if (
      changes.length &&
      changes.every((field) => field === "quantity" || field === "strength") &&
      oldDose !== newDose
    )
      return `Dose changed from ${formatDose(oldDose)} to ${formatDose(newDose)} mg.`;
  } else if (before.kind === "medication" && after.kind === "medication") {
    const a = before.medication;
    const b = after.medication;
    changed(a.name !== b.name, "name");
    changed(a.activeIngredient !== b.activeIngredient, "active substance");
    changed(a.strengthMg !== b.strengthMg, "strength");
    changed(
      (a.reminderTime ?? null) !== (b.reminderTime ?? null),
      "intake reminder",
    );
    changed((a.decimalPrecision ?? 2) !== (b.decimalPrecision ?? 2), "intake decimal places");
    changed(a.defaultQuantity !== b.defaultQuantity, "default quantity");
    changed(a.form !== b.form, "medication type");
    changed(
      a.archived !== b.archived,
      "rotation status",
    );
    changed(
      a.color !== b.color ||
        a.icon !== b.icon ||
        a.iconRotation !== b.iconRotation,
      "appearance",
    );
    changed(
      [...a.categories].sort().join() !== [...b.categories].sort().join(),
      "categories",
    );
  } else if (before.kind === "check-in" && after.kind === "check-in") {
    changed(before.words !== after.words, "journal writing");
    changed(
      [...before.moods].sort().join() !== [...after.moods].sort().join(),
      "moods",
    );
    changed(
      before.energy !== after.energy ||
        before.energyScale !== after.energyScale,
      "energy",
    );
    changed(
      before.stress !== after.stress ||
        before.stressScale !== after.stressScale,
      "stress",
    );
    for (const { key, label } of EVENING_EFFORT_RATINGS)
      changed(
        (before[key] ?? null) !== (after[key] ?? null),
        label.toLowerCase(),
      );
    changed(
      before.sleepHours !== after.sleepHours ||
        before.bedtime !== after.bedtime,
      "sleep details",
    );
  } else if (before.kind === "goal" && after.kind === "goal") {
    changed(
      before.category !== after.category ||
        before.medication?.name !== after.medication?.name,
      "goal subject",
    );
    changed(Boolean(preview.goalNoteChanged), "goal note");
    changed(
      goalLimit(before) !== goalLimit(after) ||
        goalUnit(before) !== goalUnit(after),
      "daily target",
    );
    changed(
      before.startsOn !== after.startsOn || before.endsOn !== after.endsOn,
      "goal dates",
    );
  } else if (before.kind === "timezone" && after.kind === "timezone") {
    if (before.timeZone !== after.timeZone)
      return `Journal timezone changed to ${after.timeZone.replaceAll("_", " ")}.`;
  }
  if (!changes.length) return `${label} saved.`;
  const fields = new Intl.ListFormat("en", {
    style: "long",
    type: "conjunction",
  }).format(changes);
  return `${fields[0].toUpperCase()}${fields.slice(1)} updated.`;
}

export function medicationNotificationSnapshot(
  medication: Medication,
): NotificationMedicationSnapshot {
  return {
    name: medication.name,
    activeIngredient: medication.activeIngredient,
    strengthMg: medication.strengthMg,
    defaultQuantity: medication.defaultQuantity ?? 1,
    ...(medication.decimalPrecision !== undefined ? { decimalPrecision: medication.decimalPrecision } : {}),
    ...(medication.reminderTime
      ? { reminderTime: medication.reminderTime }
      : {}),
    form: medication.form,
    color: medication.color,
    icon: medication.icon,
    iconRotation: medication.iconRotation,
    archived: medication.archived,
    categories: [...getMedicationCategories(medication)],
  };
}

export function intakeNotificationSnapshot(
  intake: Intake,
  medication: Medication | undefined,
  timeZone: string,
  dayTotal?: { count: number; totalMg: number },
): Extract<NotificationPreviewRecord, { kind: "intake" }> {
  return {
    kind: "intake",
    name: intake.medicationName,
    ...(dayTotal ? { dayTotal: { count: dayTotal.count, totalMg: dayTotal.totalMg } } : {}),
    quantity: intake.quantity,
    strengthMg: intake.strengthMg,
    form: intake.medicationForm ?? medication?.form,
    takenAt: intake.takenAt,
    timeZone,
    route: intake.route,
    ...(medication
      ? { medication: medicationNotificationSnapshot(medication) }
      : {}),
  };
}

export function checkInNotificationSnapshot(
  checkIn: DailyCheckIn,
): NotificationPreviewRecord {
  const night = checkIn.period === "morning" && checkIn.morningSleep;
  const sleep: MorningReceiptSleep = {};
  if (night) {
    for (const key of ["lightsOut", "gotUp"] as const)
      if (night[key]) sleep[key] = night[key];
    for (const key of ["lightMinutes", "dreamMinutes", "deepMinutes", "awakeMinutes", "awakenings", "reportScore"] as const)
      if (night[key] != null) sleep[key] = night[key];
    if (night.importOrigins?.sleepHours === "partial") sleep.partial = true;
  }
  return {
    kind: "check-in",
    day: checkIn.day,
    period: checkIn.period ?? "evening",
    words: reflectionStats(checkIn.note).words,
    moods: [...checkIn.moods],
    energy: checkIn.energy,
    energyScale: checkIn.energyScale ?? 5,
    stress: checkIn.stress,
    stressScale: checkIn.stressScale ?? 5,
    mentalEffort: checkIn.mentalEffort,
    physicalEffort: checkIn.physicalEffort,
    sleepHours: checkIn.sleepHours,
    ...(Object.keys(sleep).length ? { sleep } : {}),
    bedtime: checkIn.bedtime,
  };
}

export function goalNotificationSnapshot(
  goal: Goal,
  medication?: Medication,
): NotificationPreviewRecord {
  return {
    kind: "goal",
    ...(goal.dailyLimitIntakes !== undefined
      ? { dailyLimitIntakes: goal.dailyLimitIntakes }
      : { dailyLimitMg: goal.dailyLimitMg }),
    ...(goal.category ? { category: goal.category } : {}),
    startsOn: goal.startsOn,
    endsOn: goal.endsOn,
    ...(medication
      ? { medication: medicationNotificationSnapshot(medication) }
      : {}),
  };
}

/** Prefer the server receipt; without one, only a single proven new ID is safe. */
export function savedNotificationRecord<T extends { id: string }>(
  before: readonly T[],
  after: readonly T[],
  entityId?: string,
): T | undefined {
  if (entityId) return after.find((record) => record.id === entityId);
  const existing = new Set(before.map((record) => record.id));
  const added = after.filter((record) => !existing.has(record.id));
  return added.length === 1 ? added[0] : undefined;
}
