import {
  assessReference,
  type BenzoReceipt,
} from "@/features/comparisons/comparison";
import type { IntakeSnapshot } from "@/features/intakes/lib/intake-update-preview";

/** Restore only the missing nasal contributions in pre-change notification receipts.
 * Receipts are self-contained. Keep their saved oral subtotal and use only their
 * own recorded amounts and ingredient snapshots, including for since-deleted meds. */
export function receiptComparison(
  snapshot: IntakeSnapshot,
): BenzoReceipt | undefined {
  const review = snapshot.review;
  const old = review?.benzo;
  if (!old || old.includesNasal || !review) return old;
  const nasal = review.entries.filter((entry) => entry.route === "nasal");
  if (!nasal.length && snapshot.route !== "nasal") return old;

  const meds = new Map(review.medications.map((med) => [med.id, med]));
  const exclusions = [...(old.exclusions ?? [])];
  const prior = { ...old.prior };
  const total = { ...old.total };
  const estimate = (ingredient: string | undefined, mg: number) =>
    assessReference(
      {
        ingredient: ingredient ?? "",
        groups: ["benzodiazepine"],
        strengthMg: mg,
      },
      "benzodiazepine",
      1,
      "nasal",
    );
  const add = (
    sum: typeof total,
    amount: NonNullable<ReturnType<typeof estimate>["amount"]>,
  ) => {
    sum.low += amount.low;
    sum.high += amount.high;
    sum.missing--;
  };
  for (const entry of nasal) {
    if (!prior.missing || !total.missing) break;
    const mg = entry.quantity * entry.strengthMg;
    const index = exclusions.findIndex(
      (item) =>
        item.name === entry.medicationName &&
        item.takenAt === entry.takenAt &&
        item.mg === mg &&
        item.reason.startsWith("Nasal route recorded."),
    );
    const previous = index < 0 ? undefined : exclusions[index];
    const result = estimate(meds.get(entry.medicationId)?.activeIngredient, mg);
    if (result.amount) {
      add(prior, result.amount);
      add(total, result.amount);
      if (previous) exclusions.splice(index, 1);
    } else {
      const item = {
        name: entry.medicationName,
        takenAt: entry.takenAt,
        mg,
        reason: result.reason,
      };
      if (previous) exclusions[index] = item;
      else exclusions.push(item);
    }
  }

  let currentReason = old.currentReason;
  if (snapshot.route === "nasal" && total.missing > prior.missing) {
    const result = estimate(
      snapshot.medication?.activeIngredient ?? meds.get("0")?.activeIngredient,
      snapshot.quantity * snapshot.strengthMg,
    );
    if (result.amount) add(total, result.amount);
    currentReason = result.reason;
  }
  return {
    includesNasal: true,
    count: old.count,
    prior,
    total,
    currentReason,
    exclusions: exclusions.length ? exclusions : undefined,
  };
}
