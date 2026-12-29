import { captureBasis } from "@/features/comparisons/comparison";
import { checkComparisonLock } from "@/lib/server/comparison-lock";
import { assertIntakePrecision } from "@/lib/server/intake-precision";
import type { AppData, Intake } from "@/lib/domain";
import { ApiError } from "./api-error";
import { checkIntakeTiming } from "./timing-rules";
import type { UndoTarget } from "./journal-undo";

type IntakeEdit = Pick<
  Intake,
  "medicationId" | "quantity" | "route" | "takenAt" | "note"
>;

/** A different medication is a new intake; its removal and creation share one save. */
export function intakeEditMutation(
  id: string,
  input: IntakeEdit,
  replacement: { id: string; createdAt: string },
  timingOverride?: string[],
  comparisonOverride?: string[],
) {
  const current = (state: AppData) => {
    const intake = state.intakes.find((entry) => entry.id === id);
    if (!intake) throw new ApiError(404, "This intake was not found.");
    return intake;
  };
  return {
    target(state: AppData): UndoTarget {
      return current(state).medicationId === input.medicationId
        ? { kind: "intake", id }
        : { kind: "intake-replacement", id: replacement.id, previousId: id };
    },
    mutate(state: AppData) {
      const intake = current(state);
      const selected = state.medications.find((item) => item.id === input.medicationId);
      if (intake.medicationId !== input.medicationId || intake.quantity !== input.quantity)
        assertIntakePrecision(input.quantity, selected?.decimalPrecision);
      const takenAt = new Date(input.takenAt).toISOString();
      checkComparisonLock(state, input, intake, comparisonOverride);
      checkIntakeTiming(state, input, intake, timingOverride);
      if (intake.medicationId === input.medicationId) {
        Object.assign(intake, input, { takenAt });
        return;
      }
      const medication = selected;
      if (!medication || medication.archived) throw new ApiError(400, "Choose a medication in your rotation.");
      if (state.intakes.some((entry) => entry.id === replacement.id))
        throw new ApiError(
          409,
          "This intake could not be replaced. Please try again.",
        );
      state.intakes.splice(state.intakes.indexOf(intake), 1, {
        ...input,
        ...replacement,
        takenAt,
        medicationName: medication.name,
        medicationForm: medication.form,
        ...(state.stock?.some(record => record.medicationId === medication.id) && { stockForm: medication.form }),
        comparisonBasis: captureBasis(medication),
        strengthMg: medication.strengthMg,
      });
    },
  };
}
