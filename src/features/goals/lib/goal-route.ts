import { validReferenceId } from "@/features/journal/lib/journal-mentions";
import { MEDICATION_CATEGORIES } from "@/features/medications/lib/medication-categories";

export function validGoalPlanKey(key: string) {
  const subject = key.startsWith("count:") ? key.slice(6) : key;
  if (subject.startsWith("class:"))
    return MEDICATION_CATEGORIES.some(
      (item) => item.value === subject.slice(6),
    );
  return validReferenceId(subject);
}

export function decodeGoalSegment(segment: string) {
  try {
    const key = decodeURIComponent(segment);
    return validGoalPlanKey(key) ? key : null;
  } catch {
    return null;
  }
}
