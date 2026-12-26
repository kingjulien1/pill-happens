import {
  dayKey,
  fromLocalInput,
  toLocalInput,
  type Intake,
  type Medication,
} from "@/lib/domain";
import { preferredIntakeRoute, isIntakeRoute, type IntakeRoute } from "./intake-routes";

/** Raw controls stay strings; the original instant keeps seconds and DST offset. */
export type IntakeFormDraft = {
  submissionId?: string;
  medicationId: string;
  quantity: string;
  /** Empty for fresh drafts; missing legacy edit values retain the saved route. */
  route?: IntakeRoute;
  /** Manual timing from this reminder opts back into the shared Time Lock. */
  reminderUsesTimeLock?: boolean;
  clockMode?: "automatic" | "pinned";
  initialTimestamp: string;
  takenAt: string;
  timezone: string;
};

export function newIntakeFormDraft({
  intake,
  initialDay,
  reminderMedication,
  intakes = [],
  timezone,
  now = new Date(),
}: {
  intake?: Intake;
  initialDay?: string;
  reminderMedication?: Medication;
  medications: readonly Medication[];
  intakes?: readonly Intake[];
  timezone: string;
  now?: Date;
}): IntakeFormDraft {
  const medicationId = intake?.medicationId ?? reminderMedication?.id ?? "";
  const initialTimestamp =
    intake?.takenAt ??
    (initialDay && initialDay !== dayKey(now, timezone)
      ? fromLocalInput(`${initialDay}T12:00`, timezone)
      : now.toISOString());
  return {
    ...(!intake && { submissionId: crypto.randomUUID() }),
    medicationId,
    quantity: intake
      ? String(intake.quantity)
      : reminderMedication
        ? String(reminderMedication.defaultQuantity ?? 1)
        : "",
    route: intake ? (intake.route ?? "unspecified") : reminderMedication ? preferredIntakeRoute(reminderMedication.id, intakes) : undefined,
    ...(!intake && reminderMedication && { clockMode: "automatic" as const }),
    initialTimestamp,
    takenAt: toLocalInput(initialTimestamp, timezone),
    timezone,
  };
}

export function isIntakeFormDraft(value: unknown): value is IntakeFormDraft {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  if (
    (item.submissionId !== undefined &&
      (typeof item.submissionId !== "string" ||
        !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(
          item.submissionId,
        ))) ||
    (item.clockMode !== undefined &&
      item.clockMode !== "automatic" &&
      item.clockMode !== "pinned") ||
    typeof item.medicationId !== "string" ||
    item.medicationId.length > 150 ||
    typeof item.quantity !== "string" ||
    item.quantity.length > 256 ||
    (item.reminderUsesTimeLock !== undefined &&
      typeof item.reminderUsesTimeLock !== "boolean") ||
    (item.route !== undefined && !isIntakeRoute(item.route)) ||
    typeof item.initialTimestamp !== "string" ||
    item.initialTimestamp.length > 40 ||
    !Number.isFinite(Date.parse(item.initialTimestamp)) ||
    typeof item.takenAt !== "string" ||
    item.takenAt.length > 80 ||
    typeof item.timezone !== "string" ||
    item.timezone.length > 128
  )
    return false;
  try {
    toLocalInput(item.initialTimestamp, item.timezone);
    return true;
  } catch {
    return false;
  }
}

/** Interpret a restored field in the timezone in which the user entered it. */
export function intakeDraftTimestamp(
  draft: Pick<IntakeFormDraft, "initialTimestamp" | "takenAt" | "timezone">,
): string {
  return draft.takenAt === toLocalInput(draft.initialTimestamp, draft.timezone)
    ? draft.initialTimestamp
    : fromLocalInput(draft.takenAt, draft.timezone);
}

/** A timezone change adjusts the display, never silently reinterprets the dose. */
export function intakeDraftDisplayTime(
  draft: IntakeFormDraft,
  timezone: string,
): string {
  if (draft.timezone === timezone || !draft.takenAt) return draft.takenAt;
  try {
    return toLocalInput(intakeDraftTimestamp(draft), timezone);
  } catch {
    // A partially entered/invalid control remains available for correction.
    return draft.takenAt;
  }
}

/** The launch badge and picker must describe the same resumable forms. */
export function newIntakeDrafts(drafts: Readonly<Record<string, {value: unknown; updatedAt: number}>>, day = "today") {
  const base = `intake:new:${day}`;
  return Object.entries(drafts).flatMap(([key, record]) =>
    (key === base || key.startsWith(base + ":")) && isIntakeFormDraft(record.value)
      ? [{ key, value: record.value, updated: record.updatedAt }]
      : [],
  );
}
