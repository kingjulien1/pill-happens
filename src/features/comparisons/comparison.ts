import {
  dayIntakes,
  dayKey,
  type AppData,
  type Intake,
  type Medication,
} from "@/lib/domain";
import { getMedicationCategories } from "@/features/medications/lib/medication-categories";
import {
  ingredientKey,
  isComparisonGroup,
  references,
  type ComparisonGroup,
} from "./references";

export type ComparisonGoal = {
  group: ComparisonGroup;
  limit: number;
  reviewLock: boolean;
};
export type ComparisonBasis = {
  ingredient: string;
  groups: ComparisonGroup[];
  strengthMg: number;
};
export function captureBasis(med?: Medication): ComparisonBasis {
  return {
    ingredient: ingredientKey(med?.activeIngredient),
    groups: getMedicationCategories(med).filter(isComparisonGroup),
    strengthMg: med?.strengthMg ?? 0,
  };
}
type Range = { low: number; high: number };
export function referenceRange(
  basis: ComparisonBasis,
  group: ComparisonGroup,
  quantity: number,
  route?: string,
): Range | null {
  const { amounts, reference } = references[group];
  if (
    route !== "oral" ||
    !Object.hasOwn(amounts, basis.ingredient) ||
    !basis.groups.includes(group)
  )
    return null;
  const amount = amounts[basis.ingredient];
  const [min, max] = typeof amount === "number" ? [amount, amount] : amount;
  const mg = basis.strengthMg * quantity;
  return Number.isFinite(mg) && mg > 0
    ? { low: (mg * reference) / max, high: (mg * reference) / min }
    : null;
}

type Candidate = Pick<
  Intake,
  "medicationId" | "takenAt" | "quantity" | "route"
>;
export function basisFor(
  entry: Pick<Intake, "comparisonBasis" | "strengthMg">,
  med?: Medication,
) {
  return (
    entry.comparisonBasis ?? {
      ...captureBasis(med),
      strengthMg: entry.strengthMg,
    }
  );
}
export function comparisonRows(
  data: AppData,
  day: string,
  group: ComparisonGroup,
  omitId?: string,
) {
  const meds = new Map(data.medications.map((med) => [med.id, med]));
  return dayIntakes(data, day).flatMap((entry) => {
    if (entry.id === omitId) return [];
    const basis = basisFor(entry, meds.get(entry.medicationId));
    if (!basis.groups.includes(group)) return [];
    const amount = referenceRange(basis, group, entry.quantity, entry.route);
    return [
      {
        entry,
        amount,
        legacy: !entry.comparisonBasis,
        mg: basis.strengthMg * entry.quantity,
      },
    ];
  });
}
export function comparisonTotal(rows: { amount: Range | null }[]) {
  return rows.reduce(
    (sum, { amount }) => ({
      low: sum.low + (amount?.low ?? 0),
      high: sum.high + (amount?.high ?? 0),
      missing: sum.missing + Number(!amount),
    }),
    { low: 0, high: 0, missing: 0 },
  );
}
const number = new Intl.NumberFormat("en", { maximumSignificantDigits: 4 });
export function displayRange({ low, high }: Range) {
  return low === high
    ? number.format(low)
    : number.format(low) + "–" + number.format(high);
}

/** Client preview and atomic server write use the same threshold, including the
 * proposed entry. Unconvertible entries prompt review instead of counting as zero. */
export function comparisonLocks(
  data: AppData,
  input: Candidate,
  original?: Intake,
) {
  if (!data.comparisonGoals?.some((goal) => goal.reviewLock)) return [];
  const same =
    original?.medicationId === input.medicationId ? original : undefined;
  const med = data.medications.find((item) => item.id === input.medicationId);
  const basis = same ? basisFor(same, med) : captureBasis(med);
  const day = dayKey(input.takenAt, data.settings.timezone);
  return data.comparisonGoals.flatMap((goal) => {
    if (!goal.reviewLock || !basis.groups.includes(goal.group)) return [];
    const amount = referenceRange(
      basis,
      goal.group,
      input.quantity,
      input.route,
    );
    const rows = comparisonRows(data, day, goal.group, original?.id);
    const total = comparisonTotal([...rows, { amount }]);
    if (!total.missing && total.high < goal.limit - 1e-10 * goal.limit)
      return [];
    const key = JSON.stringify([
      goal.group,
      goal.limit,
      day,
      input.medicationId,
      input.route,
      input.quantity,
      total.low,
      total.high,
      total.missing,
    ]);
    return [
      {
        key,
        goal,
        total,
        proposed: amount,
        comparable: rows.length + 1 - total.missing,
      },
    ];
  });
}
