import { captureBasis } from "@/features/comparisons/comparison";
import { checkComparisonLock } from "@/lib/server/comparison-lock";
import { assertIntakePrecision } from "@/lib/server/intake-precision";
import { randomUUID } from "node:crypto";
import { api, ApiError, jsonBody } from "@/lib/server/api";
import { mutateStateWithUndo } from "@/lib/server/store";
import { dayKey } from "@/lib/domain";
import { createIntakeSchema } from "@/lib/server/validation";
import { checkIntakeTiming } from "@/lib/server/timing-rules";

export const runtime = "nodejs";

export function POST(request: Request) {
  return api(
    request,
    async () => {
      const { draftId, reminderDay, timingOverride, comparisonOverride, ...input } =
        createIntakeSchema.parse(await jsonBody(request));
      const id = draftId ?? randomUUID();
      const createdAt = new Date().toISOString();
      return mutateStateWithUndo({ kind: "intake", id }, (state) => {
        // The repository reruns this check on contention, including simultaneous
        // submissions from two devices holding the same unfinished dose.
        if (draftId && state.intakes.some((entry) => entry.id === id))
          throw new ApiError(
            409,
            "This draft was already logged. Open the saved intake to edit it, or start a new draft.",
          );
        const medication = state.medications.find(
          (item) => item.id === input.medicationId && !item.archived,
        );
        if (!medication)
          throw new ApiError(400, "Choose a medication in your rotation.");
        assertIntakePrecision(input.quantity, medication.decimalPrecision);
        if (
          reminderDay &&
          (dayKey(input.takenAt, state.settings.timezone) !== reminderDay ||
            state.intakes.some(
              (entry) =>
                entry.medicationId === medication.id &&
                dayKey(entry.takenAt, state.settings.timezone) === reminderDay,
            ))
        ) {
          throw new ApiError(
            409,
            "The daily log has changed. Reopen it to review this reminder.",
          );
        }
        if (state.intakes.length >= 200_000)
          throw new ApiError(
            400,
            "Your journal has reached its limit. Export a backup before continuing.",
          );
        checkComparisonLock(state, input, undefined, comparisonOverride);
        checkIntakeTiming(state, input, undefined, timingOverride);
        state.intakes.push({
          ...input,
          id,
          takenAt: new Date(input.takenAt).toISOString(),
          createdAt,
          medicationName: medication.name,
          medicationForm: medication.form,
          ...(state.stock?.some(record => record.medicationId === medication.id) && { stockForm: medication.form }),
          comparisonBasis: captureBasis(medication),
          strengthMg: medication.strengthMg,
        });
      });
    },
    { mutation: true },
  );
}
