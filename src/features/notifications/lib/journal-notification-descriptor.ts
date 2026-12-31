import { z } from "zod";
import { MEDICATION_TYPE_VALUES } from "@/features/medications/lib/medication-types";
import { currentCategoryLabel, MEDICATION_CATEGORY_VALUES, OPIOID_CATEGORY_LABEL } from "@/features/medications/lib/medication-categories";
import { INTAKE_ROUTE_VALUES } from "@/features/intakes/lib/intake-routes";
import { MEDICATION_COLORS, isMedicationIcon } from "@/features/medications/lib/medication-appearance";
import { DAILY_MOODS } from "@/features/check-ins/lib/daily-check-in";
import { isValidDayKey } from "@/lib/domain";

const text = z.string().max(100_000);
const finite = z.number().finite();
const positive = finite.nonnegative();
const day = z.string().refine(isValidDayKey);
const timestamp = z
  .string()
  .refine((value) => Number.isFinite(Date.parse(value)));
const timezone = z.string().refine((value) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
});
const colors = new Set<string>(MEDICATION_COLORS.map(({ value }) => value));
const moods = new Set<string>(DAILY_MOODS.map(({ value }) => value));
const medication = z.object({
  name: text,
  activeIngredient: text.optional(),
  strengthMg: positive,
  defaultQuantity: positive,
  decimalPrecision: z.number().int().min(0).max(6).optional(),
  reminderTime: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
    .nullish(),
  form: z.enum(MEDICATION_TYPE_VALUES),
  color: z.string().refine((value) => colors.has(value)),
  icon: z.string().refine(isMedicationIcon).optional(),
  iconRotation: finite.optional(),
  archived: z.boolean(),
  categories: z.array(z.enum(MEDICATION_CATEGORY_VALUES)),
});
const equivalentTotal = z.object({low: finite.nonnegative(), high: finite.nonnegative(), missing: z.number().int().nonnegative()});
const previewRecord = z.union([
  z.object({
    kind: z.literal("intake"),
    lockedUntil: finite.optional(),
    lockLabel: text.optional(),
    review: z.object({
      shared: z.boolean(),
      benzo: z.object({includesNasal: z.literal(true).optional(), prior:equivalentTotal, total:equivalentTotal, count:z.number().int().positive(),
        currentReason: z.string().max(160).optional(),
        exclusions: z.array(z.object({name: text, takenAt: timestamp, mg: positive, reason: z.string().max(160)})).optional()}).optional(),
      medications: z.array(medication.extend({ id: text })),
      entries: z.array(z.object({
        lockedUntil: finite.optional(), medicationId: text, medicationName: text, quantity: positive, strengthMg: positive,
        medicationForm: z.enum(MEDICATION_TYPE_VALUES).optional(),
        route: z.enum(INTAKE_ROUTE_VALUES).optional(), takenAt: timestamp,
      })),
    }).optional(),
    dayTotal: z.object({ count: z.number().int().positive(), totalMg: positive }).optional(),
    name: text,
    quantity: positive,
    strengthMg: positive,
    form: z.enum(MEDICATION_TYPE_VALUES).optional(),
    takenAt: timestamp,
    timeZone: timezone,
    route: z.enum(INTAKE_ROUTE_VALUES).optional(),
    medication: medication.optional(),
  }),
  z.object({ kind: z.literal("medication"), medication }),
  z.object({
    kind: z.literal("check-in"),
    day,
    period: z.enum(["morning", "evening"]),
    words: positive,
    moods: z.array(z.string().refine((value) => moods.has(value))),
    energy: finite.nullable(),
    energyScale: positive,
    stress: finite.nullable(),
    stressScale: positive,
    mentalEffort: z.number().int().min(1).max(10).nullish(),
    physicalEffort: z.number().int().min(1).max(10).nullish(),
    sleepHours: positive.nullable(),
    sleep: z.object({
      lightsOut: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).optional(),
      gotUp: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).optional(),
      lightMinutes: positive.optional(), dreamMinutes: positive.optional(), deepMinutes: positive.optional(),
      awakeMinutes: positive.optional(), awakenings: positive.optional(), reportScore: positive.optional(),
      partial: z.boolean().optional(),
    }).optional(),
    bedtime: z.string().nullable().optional(),
  }),
  z
    .object({
      kind: z.literal("goal"),
      medication: medication.optional(),
      category: z.enum(MEDICATION_CATEGORY_VALUES).optional(),
      startsOn: day,
      endsOn: day.nullable(),
    })
    .and(
      z.union([
        z.object({
          dailyLimitMg: positive,
          dailyLimitIntakes: z.never().optional(),
        }),
        z.object({
          dailyLimitIntakes: positive.int(),
          dailyLimitMg: z.never().optional(),
        }),
      ]),
    ),
  z.object({ kind: z.literal("timezone"), timeZone: timezone }),
]);

/** Only local journal destinations can be restored as executable links. */
export const notificationHref = z
  .string()
  .max(4_096)
  .refine((value) =>
    /^\/(?:$|[?#]|(?:history|medications|goals|journal|guide|developer-guide|streaks)(?:[/?#]|$))/.test(
      value,
    ),
  );

export const notificationReceipt = z.object({
  token: z.string().min(1).max(1_000_000),
  expiresAt: timestamp,
});

/** Versioned display data and a server-verified command; never a saved closure. */
export const journalNotificationDescriptor = z.object({
  version: z.literal(1),
  kind: z.enum(["success", "error", "info", "warning", "loading", "update"]),
  heading: text,
  message: text,
  dismissible: z.boolean(),
  variant: z.enum(["intake-saved", "unchanged"]).optional(),
  details: z
    .object({
      preview: z
        .object({
          before: previewRecord.optional(),
          after: previewRecord.optional(),
          medicationChanged: z.boolean().optional(),
          goalNoteChanged: z.boolean().optional(),
        })
        .optional(),
      lock: z.object({ lockedUntil: finite.min(0).max(8.64e15), timeZone: timezone, label: text }).optional(),
      goalCheckIn: z.object({ scope: z.enum(["medication", "category", "type"]), target: text, label: text, day }).optional(),
      paragraphs: z.array(text).optional(),
      facts: z.array(z.object({ label: text, value: text })).optional(),
      links: z
        .array(z.object({ label: text, href: notificationHref }))
        .optional(),
      footer: text.optional(),
    })
    .optional(),
  undo: z
    .object({
      receipt: notificationReceipt,
      label: text.optional(),
      pendingLabel: text.optional(),
      successLabel: text.optional(),
    })
    .optional(),
});

export type PersistedNotificationDescriptor = z.infer<
  typeof journalNotificationDescriptor
>;

/** Refresh generated category copy in both queued and archived receipts. The
 * category ID, signed undo receipt, medication names and authored text stay intact. */
export function currentNotificationCategoryLabels<
  T extends Pick<PersistedNotificationDescriptor, "heading" | "message" | "details">,
>(notice: T): T {
  const { details } = notice;
  const record = details?.preview?.after ?? details?.preview?.before;
  const subject = details?.goalCheckIn;
  const classFact = details?.facts?.find(fact => fact.label === "Medication class");
  const categoryGoal = record?.kind === "goal"
    ? record.category === "opioid"
    : classFact && currentCategoryLabel(classFact.value) === OPIOID_CATEGORY_LABEL;

  // Quota-limited history records can contain just the generated two-line summary.
  const textOnlyGoal = !details && / daily max (saved|updated|removed)\.$/.test(notice.heading);
  let message = notice.message;
  if (categoryGoal || textOnlyGoal) {
    message = message.replace(/^(.+?)( · )/, (_, name, dot) => currentCategoryLabel(name) + dot);
  } else if (message.startsWith("Categories: ")) {
    const sides = message.slice("Categories: ".length).split(" → ");
    message = "Categories: " + sides.map(side =>
      side.split(", ").map(currentCategoryLabel).join(", ")
    ).join(" → ");
  }

  const relabelSubject = subject?.scope === "category" && subject.target === "opioid" &&
    subject.label !== OPIOID_CATEGORY_LABEL;
  if (!details || (!relabelSubject && !categoryGoal))
    return message === notice.message ? notice : { ...notice, message };

  const updated = { ...details };
  if (relabelSubject) updated.goalCheckIn = { ...subject, label: OPIOID_CATEGORY_LABEL };
  if (categoryGoal) {
    if (classFact) updated.facts = details.facts?.map(fact =>
      fact === classFact ? { ...fact, value: currentCategoryLabel(fact.value) } : fact
    );
    if (details.paragraphs) updated.paragraphs = details.paragraphs.map(line =>
      line.replace(/^(Your daily goal for )(.+?)( is )/, (_, start, name, end) =>
        start + currentCategoryLabel(name) + end)
    );
  }
  return { ...notice, message, details: updated };
}

export function isPersistedNotificationDescriptor(
  value: unknown,
): value is PersistedNotificationDescriptor {
  return journalNotificationDescriptor.safeParse(value).success;
}
