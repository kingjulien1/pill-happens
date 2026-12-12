import {
  MedicationGlyph,
  MedicationTypeIcon,
} from "@/features/medications/medication-icon";
import { MedicationCategoryGlyph } from "@/features/medications/medication-category-glyph";
import { getMedicationOutlineIcon } from "@/features/medications/lib/medication-appearance";
import type { MedicationCategory } from "@/features/medications/lib/medication-categories";
import type { MedicationType } from "@/features/medications/lib/medication-types";
import type { TimingRule } from "./timing-rules";

export function TimingSubjectGlyph({
  rule,
  medicationIcon,
  colored = false,
}: {
  rule?: TimingRule;
  colored?: boolean;
  medicationIcon?: string;
}) {
  return rule?.scope === "category" ? (
    <MedicationCategoryGlyph
      category={rule.target as MedicationCategory}
      outline={!colored}
    />
  ) : rule?.scope === "type" ? (
    <MedicationTypeIcon type={rule.target as MedicationType} />
  ) : (
    <MedicationGlyph
      icon={colored ? medicationIcon : getMedicationOutlineIcon(medicationIcon)}
    />
  );
}
