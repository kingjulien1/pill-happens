import { basisFor, captureBasis, journalRouteBasis } from "@/features/comparisons/comparison";
import { z } from "zod";
import type { AppData, Intake } from "@/lib/domain";
import { MEDICATION_TYPE_VALUES } from "@/features/medications/lib/medication-types";
import { MEDICATION_CATEGORY_VALUES } from "@/features/medications/lib/medication-categories";
import {
  timingIndex,
  benzoEstimate,
  sameIntakeTiming,
  assessTiming,
  timingConflictsAcknowledged,
  intervalText,
  ruleLabel,
  type TimingRule,
} from "@/features/timing-rules/timing-rules";
import { ApiError } from "./api-error";

const minutes = z
  .number()
  .int()
  .positive("Enter at least one minute.")
  .max(525_600_000);
export const timingRuleInput = z.discriminatedUnion("scope", [
  z.object({
    scope: z.literal("medication"),
    target: z.string().min(1),
    minutes,
  }),
  z.object({
    scope: z.literal("type"),
    target: z.enum(MEDICATION_TYPE_VALUES),
    minutes,
  }),
  z.object({
    scope: z.literal("category"),
    target: z.enum(MEDICATION_CATEGORY_VALUES),
    diazepamThresholdMg: z.number().positive().finite().optional(),
    minutes,
  }),
]);

export function saveTimingRule(
  state: AppData,
  rule: TimingRule,
  editing: boolean,
) {
  if (rule.diazepamThresholdMg !== undefined && (rule.scope !== "category" || rule.target !== "benzodiazepine")) throw new ApiError(400, "Equivalent thresholds apply only to benzodiazepines.");
  const rules = state.timingRules ?? [];
  const original = rules.find((r) => r.id === rule.id);
  if (editing && !original)
    throw new ApiError(404, "This timing rule was removed.");
  if (
    rule.scope === "medication" &&
    !(original?.scope === rule.scope && original.target === rule.target) &&
    !state.medications.some((m) => m.id === rule.target && !m.archived)
  )
    throw new ApiError(400, "Choose a medication in rotation.");
  if (
    rules.some(
      (r) =>
        r.id !== rule.id && r.scope === rule.scope && r.target === rule.target,
    )
  )
    throw new ApiError(
      409,
      "A rule already covers this selection. Open it to change the interval.",
    );
  state.timingRules = editing
    ? rules.map((r) => (r.id === rule.id ? rule : r))
    : [...rules, rule];
}

export function checkIntakeTiming(
  state: AppData,
  input: Pick<Intake, "medicationId" | "takenAt"> & Partial<Pick<Intake, "quantity" | "route">>,
  original?: Intake,
  acknowledged?: string[],
) {
  if (!state.timingRules?.length) return;
  const at = Date.parse(input.takenAt);
  const med = state.medications.find(item => item.id === input.medicationId);
  const same = original?.medicationId === input.medicationId ? original : undefined;
  const basis = same ? basisFor(same, med) : captureBasis(med);
  const index = timingIndex(state, original?.id);
  const applicable = index.forMedication(input.medicationId, same?.medicationForm, basis);
  if (sameIntakeTiming(original, input.medicationId, at) && (!applicable.some(s => s.rule.diazepamThresholdMg) || (input.quantity === same?.quantity && journalRouteBasis(input.route) === journalRouteBasis(same?.route)))) return;
  const check = assessTiming(applicable, at, input.quantity, benzoEstimate(basis, input.quantity ?? 1, input.route));
  if (!timingConflictsAcknowledged(check.conflicts, acknowledged)) {
    const rule = (check.next ?? check.prior)!.rule;
    throw new ApiError(
      409,
      ruleLabel(rule, state.medications) +
        " requires a timing override (rule limit " +
        intervalText(rule.minutes) +
        "). Check Time Taken and nearby entries.",
    );
  }
}
