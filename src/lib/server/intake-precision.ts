import { fitsIntakePrecision } from "@/features/medications/lib/intake-precision";
import { ApiError } from "./api-error";

/** Check the committed medication inside the write so a stale form cannot change a dose. */
export function assertIntakePrecision(quantity: number, precision?: number) {
  if (precision !== undefined && !fitsIntakePrecision(quantity, precision))
    throw new ApiError(400, `This medication allows ${precision} decimal places in an intake amount. Review the amount and try again.`);
}
