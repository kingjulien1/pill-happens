import { comparisonLocks } from "@/features/comparisons/comparison";
import type { AppData, Intake } from "@/lib/domain";
import { ApiError } from "./api-error";

export function checkComparisonLock(
  data: AppData,
  input: Parameters<typeof comparisonLocks>[1],
  original?: Intake,
  acknowledged?: string[],
) {
  if (
    comparisonLocks(data, input, original).some(
      (lock) => !acknowledged?.includes(lock.key),
    )
  )
    throw new ApiError(
      409,
      "Review the comparison goal for this tracking day before recording this intake. Refresh if the total has changed.",
    );
}
