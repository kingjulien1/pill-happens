import { formatDose, toLocalInput } from "@/lib/domain";
import { currentCategoryLabel } from "@/features/medications/lib/medication-categories";
import { INTAKE_ROUTES } from "@/features/intakes/lib/intake-routes";
import {
  intakeUpdatePreview,
  type IntakeSnapshot,
} from "@/features/intakes/lib/intake-update-preview";
import type { NotificationChangePreview } from "./notification-change-preview";

export type ReceiptLineFields = Pick<
  IntakeSnapshot,
  | "takenAt"
  | "timeZone"
  | "quantity"
  | "strengthMg"
  | "route"
  | "lockedUntil"
  | "lockLabel"
> & Partial<Pick<IntakeSnapshot, "name">>;

/** The visible line and plain-text history use the same readings and journal timezone. */
export function receiptLineParts(record: ReceiptLineFields, now = Date.now()) {
  if (!Number.isFinite(record.quantity * record.strengthMg)) return;
  try {
    const clock = (at: string | Date) =>
      toLocalInput(at, record.timeZone).slice(11);
    const route = INTAKE_ROUTES.find((item) => item.value === record.route);
    return {
      time: clock(record.takenAt),
      // Older save receipts kept the display label, rather than a category ID.
      lockLabel: record.lockLabel && record.lockLabel !== record.name ? currentCategoryLabel(record.lockLabel) : record.lockLabel,
      quantity: formatDose(record.quantity),
      strength: formatDose(record.strengthMg) + "mg",
      route:
        route && route.value !== "unspecified" ? route.label.toLowerCase() : "",
      until:
        record.lockedUntil && record.lockedUntil > now
          ? clock(new Date(record.lockedUntil))
          : "",
    };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
  }
}

export function intakeNotificationText({
  before,
  after,
}: NotificationChangePreview) {
  if (after?.kind !== "intake" || (before && before.kind !== "intake")) return;
  const line = receiptLineParts(after);
  if (!line) return;
  const dose = formatDose(after.quantity * after.strengthMg);
  const change = before && intakeUpdatePreview(before, after).rows[0];
  const message = change
    ? `${change.label}: ${change.before} → ${change.after}`
    : [`Taken ${line.time}`, `${line.quantity} × ${line.strength}`, line.route]
        .filter(Boolean)
        .join(" · ");
  return {
    heading: before
      ? `${dose} mg intake updated for ${after.name}.`
      : `${dose} mg recorded for ${after.name}.`,
    message,
  };
}

/** Archived receipts can outlive their structured preview (e.g. storage quota).
 * In that case carry through only values explicitly printed by the save receipt. */
export function historyIntakeDose(
  heading: string,
  message: string,
  intake?: Pick<IntakeSnapshot, "quantity" | "strengthMg">,
) {
  if (intake)
    return {
      calculation: `${formatDose(intake.quantity)} × ${formatDose(intake.strengthMg)}mg`,
      amount: formatDose(intake.quantity * intake.strengthMg) + "mg",
    };
  const total = /^([\d,.]+) mg (?:recorded|intake updated) for .+\.$/.exec(
    heading,
  );
  if (!total) return;
  const taken = /^Taken \d\d:\d\d · ([\d,.]+ × [\d,.]+mg)(?: · |$)/.exec(
    message,
  );
  return { calculation: taken?.[1], amount: total[1] + "mg" };
}
