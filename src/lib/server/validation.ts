import { MAX_INTAKE_DECIMALS } from "@/features/medications/lib/intake-precision";
import { DAILY_JOURNAL_MAX_LENGTH } from "@/features/journal/lib/daily-journal";
import {
  getMorningSleepValidationError,
  groupNightSounds,
  hasMorningSleepData,
  recordedStageMinutes,
  sleepTargetMinutes,
} from "@/features/check-ins/sleep/lib/morning-sleep";
import { isImportOrigins, reportSleepTotal, type ImportOrigins } from "@/features/check-ins/sleep/lib/sleep-report-calculations";
import { z } from "zod";
import { isValidDayKey } from "@/lib/domain";
import { MEDICATION_TYPE_VALUES } from "@/features/medications/lib/medication-types";
import { INTAKE_ROUTE_VALUES } from "@/features/intakes/lib/intake-routes";
import {
  MEDICATION_CATEGORY_VALUES,
  normalizeMedicationCategories,
} from "@/features/medications/lib/medication-categories";
import { resolveMedicationCategoryPatch } from "./medication-category-patch";
import {
  DAILY_CHECK_IN_PERIODS,
  DAILY_MOOD_VALUES,
  DAILY_REFLECTION_MAX_LENGTH,
  WHAT_HELPED_MAX_LENGTH,
} from "@/features/check-ins/lib/daily-check-in";
import {
  isMedicationIcon,
  MEDICATION_COLORS,
} from "@/features/medications/lib/medication-appearance";

export const positiveAmount = z
  .number()
  .finite()
  .positive("Enter an amount greater than zero.")
  .max(100_000, "This amount is too large.");
const journalClock = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Enter a valid 24-hour time (HH:mm).");
const medicationFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a medication name.")
    .max(100, "Keep the name under 100 characters."),
  activeIngredient: z
    .string()
    .trim()
    .max(160, "Keep the active ingredient to 160 characters or fewer.")
    .optional(),
  isBenzodiazepine: z.boolean().optional(),
  isOpioid: z.boolean().optional(),
  categories: z
    .array(z.enum(MEDICATION_CATEGORY_VALUES))
    .max(
      MEDICATION_CATEGORY_VALUES.length,
      "Choose only registered medication categories.",
    )
    .refine(
      (values) => new Set(values).size === values.length,
      "Choose each medication category only once.",
    )
    .transform(normalizeMedicationCategories)
    .optional(),
  strengthMg: positiveAmount,
  decimalPrecision: z.number().int().min(0).max(MAX_INTAKE_DECIMALS).optional(),
  reminderTime: journalClock.nullable().optional(),
  defaultQuantity: positiveAmount
    .min(0.000001, "Use an intake amount of at least 0.000001.")
    .max(10_000, "This quantity is too large.")
    .optional(),
  form: z.enum(MEDICATION_TYPE_VALUES),
  color: z.enum(MEDICATION_COLORS.map((color) => color.value)),
  icon: z
    .string()
    .max(64, "Choose an icon or a single emoji.")
    .refine(isMedicationIcon, "Choose an icon or a single emoji.")
    .optional(),
  iconRotation: z.number().int().min(0).max(359).optional(),
});
export const medicationSchema = medicationFieldsSchema.transform((input) => ({
  ...input,
  ...resolveMedicationCategoryPatch(undefined, input),
}));
export const medicationPatchSchema = medicationFieldsSchema
  .partial()
  .extend({ archived: z.boolean().optional() })
  .transform((input) => ({
    ...input,
    ...resolveMedicationCategoryPatch(undefined, input),
  }));

export const intakeSchema = z.object({
  comparisonOverride: z.array(z.string().max(512)).max(20).optional(),
  timingOverride: z.array(z.string().max(1024)).max(64).optional(),
  medicationId: z.string().uuid("Choose a medication."),
  quantity: positiveAmount.max(10_000, "This quantity is too large."),
  route: z.enum(INTAKE_ROUTE_VALUES).optional(),
  takenAt: z
    .string()
    .datetime({ offset: true, message: "Enter a valid date and time." })
    .refine(
      (value) =>
        Number.isFinite(Date.parse(value)) && Date.parse(value) <= Date.now(),
      "An intake cannot be in the future.",
    ),
  note: z
    .string()
    .trim()
    .max(2000, "Keep notes under 2,000 characters.")
    .default(""),
});

const calendarDate = z
  .string()
  .refine(isValidDayKey, "Choose a valid calendar date.");

export const createIntakeSchema = intakeSchema.extend({
  draftId: z.string().uuid().optional(),
  reminderDay: calendarDate.optional(),
});

const morningRating = z
  .number()
  .finite()
  .int()
  .min(1)
  .max(10)
  .nullable()
  .default(null);
const morningMinutes = z
  .number()
  .finite()
  .int()
  .min(0)
  .max(1_440)
  .nullable()
  .default(null);
const morningClock = journalClock.nullable().default(null);
const nightSoundFields = {
  snoringMinutes: z.number().int().min(0).max(1440).optional(),
  coughingRate: z.number().finite().nonnegative().optional(),
};

export const morningSleepSchema = z
  .object({
    importOrigins: z.custom<ImportOrigins>(isImportOrigins).optional(),
    reportScore: z.number().int().min(0).max(100).optional(),
    regularity: z.number().int().min(0).max(100).optional(),
    dreamMinutes: z.number().int().min(0).max(1440).optional(),
    lightMinutes: z.number().int().min(0).max(1440).optional(),
    deepMinutes: z.number().int().min(0).max(1440).optional(),
    ...nightSoundFields,
    nightSounds: z.object(nightSoundFields).strict().optional(),
    dreamRecall: morningRating,
    sleepiness: morningRating,
    sleepDepth: morningRating,
    restfulness: morningRating,
    sleepQuality: morningRating,
    lightsOut: morningClock,
    gotUp: morningClock,
    fellAsleep: journalClock.optional(),
    outOfBed: journalClock.optional(),
    fallAsleepMinutes: morningMinutes,
    awakenings: z
      .number()
      .finite()
      .int()
      .min(0)
      .max(100)
      .nullable()
      .default(null),
    awakeMinutes: morningMinutes,
    totalSleepMinutes: morningMinutes,
    extraSleepMinutes: morningMinutes,
  })
  .strict()
  .transform((sleep) => {
    const grouped = groupNightSounds(sleep);
    const independentlyCalculated = grouped.importOrigins && reportSleepTotal(grouped).minutes;
    const total = independentlyCalculated === grouped.totalSleepMinutes
      ? independentlyCalculated
      : recordedStageMinutes(grouped);
    if (total == null || !Number.isFinite(total)) return grouped;
    return {
      ...grouped,
      totalSleepMinutes: total,
      extraSleepMinutes: Math.max(0, sleepTargetMinutes - total),
    };
  })
  .superRefine((sleep, context) => {
    const message = getMorningSleepValidationError(sleep);
    if (message)
      context.addIssue({
        code: "custom",
        path: ["totalSleepMinutes"],
        message,
      });
  })
  .transform((sleep) => (hasMorningSleepData(sleep) ? sleep : null));

const checkInScale = z.number().finite().int().min(1).max(10).nullable();
const checkInRatingScale = z.union([z.literal(5), z.literal(10)]).optional();
export const dailyCheckInSchema = z
  .object({
    day: calendarDate,
    period: z.enum(DAILY_CHECK_IN_PERIODS).default("evening"),
    sharedJournal: z.literal(true).optional(),
    expectedCheckInAt: z.string().max(64).refine(value => Number.isFinite(Date.parse(value))).nullable().optional(),
    note: z.string().max(DAILY_JOURNAL_MAX_LENGTH).default(""),
    // Optional only for older clients: the writer still checks different notes.
    expectedUpdatedAt: z
      .string()
      .max(64)
      .refine(
        (value) => Number.isFinite(Date.parse(value)),
        "Invalid reflection version.",
      )
      .nullable()
      .optional(),
    moods: z
      .array(z.enum(DAILY_MOOD_VALUES))
      .refine(
        (moods) => new Set(moods).size === moods.length,
        "Choose each mood only once.",
      )
      .default([]),
    energy: checkInScale.default(null),
    stress: checkInScale.default(null),
    mentalEffort: checkInScale.optional(),
    physicalEffort: checkInScale.optional(),
    energyScale: checkInRatingScale,
    stressScale: checkInRatingScale,
    // Evening no longer edits sleep: omission must retain the saved duration.
    sleepHours: z.number().finite().min(0).max(24).nullable().optional(),
    morningSleep: morningSleepSchema.nullable().optional(),
    bedtime: journalClock.nullable().optional(),
    helped: z
      .string()
      .trim()
      .max(
        WHAT_HELPED_MAX_LENGTH,
        `Keep what helped to ${WHAT_HELPED_MAX_LENGTH} characters or fewer.`,
      )
      .default(""),
  })
  .superRefine((entry, context) => {
    if (!entry.sharedJournal && entry.note.length > DAILY_REFLECTION_MAX_LENGTH) context.addIssue({ code: "custom", path: ["note"], message: "Keep your reflection to 100,000 characters or fewer." });
    for (const field of ["energy", "stress"] as const) {
      if (entry[field] !== null && entry[field] > (entry[`${field}Scale`] ?? 5))
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Use a whole rating within its stated scale.",
        });
    }
    if (
      entry.period === "morning" &&
      (entry.mentalEffort !== undefined || entry.physicalEffort !== undefined)
    )
      context.addIssue({
        code: "custom",
        path: ["period"],
        message: "Effort ratings belong to the Evening Check-In.",
      });
    if (entry.period !== "morning" && entry.morningSleep !== undefined)
      context.addIssue({
        code: "custom",
        path: ["morningSleep"],
        message: "Sleep details belong to the Morning Check-In.",
      });
    if (entry.period !== "evening" && entry.bedtime != null)
      context.addIssue({
        code: "custom",
        path: ["bedtime"],
        message: "Tonight’s bedtime belongs to the Evening Check-In.",
      });
  })
  .transform((entry) => {
    const result = { ...entry };
    const { morningSleep } = result;
    if (entry.sleepHours === undefined) {
      if (entry.period === "morning") result.sleepHours = null;
      else delete result.sleepHours;
    }
    // Missing old-client values stay absent; Morning never owns this field.
    if (entry.bedtime === undefined || entry.period !== "evening")
      delete result.bedtime;
    // Omitted fields stay absent for legacy clients. Explicit null clears sleep.
    if (morningSleep === undefined) delete result.morningSleep;
    else
      result.sleepHours =
        morningSleep?.totalSleepMinutes === null || morningSleep === null
          ? null
          : morningSleep.totalSleepMinutes / 60;
    return result;
  })
  .refine(
    (entry) =>
      Boolean(entry.note.trim() || entry.helped || entry.moods.length) ||
      entry.energy !== null ||
      entry.stress !== null ||
      entry.mentalEffort != null ||
      entry.physicalEffort != null ||
      entry.sleepHours != null ||
      entry.bedtime != null ||
      hasMorningSleepData(
        "morningSleep" in entry ? entry.morningSleep : undefined,
      ),
    "Add a few words, a mood, or one of the optional details before saving.",
  );

export type DailyCheckInInput = z.infer<typeof dailyCheckInSchema>;

const dailyGoalMaximum = z
  .number()
  .finite()
  .nonnegative("Enter a daily maximum of zero or greater.")
  .max(100_000, "This amount is too large.");

export const goalSchema = z
  .object({
    startsOn: calendarDate,
    endsOn: calendarDate.nullable().default(null),
    note: z
      .string()
      .trim()
      .max(2000, "Keep notes under 2,000 characters.")
      .default(""),
  })
  .and(
    z.union([
      z.object({
        medicationId: z.string().uuid("Choose a medication."),
        category: z.never().optional(),
      }),
      z.object({
        category: z.enum(MEDICATION_CATEGORY_VALUES),
        medicationId: z.never().optional(),
      }),
    ]),
  )
  .and(
    z.union([
      z.object({
        dailyLimitMg: dailyGoalMaximum,
        dailyLimitIntakes: z.never().optional(),
      }),
      z.object({
        dailyLimitIntakes: dailyGoalMaximum.int(
          "Enter a whole number of intakes.",
        ),
        dailyLimitMg: z.never().optional(),
      }),
    ]),
  )
  .refine((goal) => !goal.endsOn || goal.endsOn >= goal.startsOn, {
    message: "The end date must be on or after the start date.",
    path: ["endsOn"],
  });

export const settingsSchema = z.object({
  timezone: z
    .string()
    .max(100)
    .refine((value) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: value }).format();
        return true;
      } catch {
        return false;
      }
    }, "Choose a valid IANA time zone."),
});
