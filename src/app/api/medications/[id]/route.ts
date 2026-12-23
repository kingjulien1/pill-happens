import { assertIntakePrecision } from "@/lib/server/intake-precision";
import { api, ApiError, jsonBody } from "@/lib/server/api";
import { mutateStateWithUndo } from "@/lib/server/store";
import { medicationPatchSchema } from "@/lib/server/validation";
import { resolveMedicationCategoryPatch } from "@/lib/server/medication-category-patch";

export const runtime = "nodejs";

export function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return api(
    request,
    async () => {
      const { id } = await context.params;
      const input = medicationPatchSchema.parse(await jsonBody(request));
      return mutateStateWithUndo({ kind: "medication", id }, (state) => {
        const medication = state.medications.find((item) => item.id === id);
        if (!medication)
          throw new ApiError(404, "This medication was not found.");
        assertIntakePrecision(input.defaultQuantity ?? medication.defaultQuantity ?? 1, input.decimalPrecision ?? medication.decimalPrecision);
        // A legacy blank may still have a verified product link from the backfill.
        if (input.activeIngredient === "" && medication.activeIngredient === "") {
          for (const substance of state.activeSubstances ?? []) {
            if (!substance.medicationIds.includes(id)) continue;
            substance.medicationIds = substance.medicationIds.filter(m => m !== id);
            substance.revision++;
          }
        }
        Object.assign(
          medication,
          input,
          resolveMedicationCategoryPatch(medication, input),
        );
        // The store updates every linked intake in this same atomic save.
      });
    },
    { mutation: true },
  );
}
