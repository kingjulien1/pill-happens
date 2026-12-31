import { MEDICATION_TYPE_VALUES } from "@/features/medications/lib/medication-types";
import { z } from "zod";
import { ApiError } from "@/lib/server/api-error";
import { isValidDayKey, type AppData } from "@/lib/domain";
import { stockPriorities, type StockRecord } from "@/features/stock/stock";

const units = z.number().finite().min(0).max(100_000_000);
const day = z
  .string()
  .refine(
    (value) => !value || isValidDayKey(value),
    "Enter a valid calendar date.",
  );
const fields = z.object({
  warnings: z.boolean(),
  threshold: units,
  capacity: units.positive().nullable().optional(),
  priority: z.enum(stockPriorities).optional(),
  leadDays: z.number().int().min(0).max(365).optional(),
  location: z.string().trim().max(120),
  refillOn: day,
  expiresOn: day,
  note: z.string().trim().max(500),
});
export const stockCommand = z.object({
  medicationId: z.string().min(1),
  form: z.enum(MEDICATION_TYPE_VALUES),
  strengthMg: z.number().positive(),
  previous: z.string().nullable(),
  action: z.discriminatedUnion("kind", [
    fields.extend({ kind: z.literal("count"), quantity: units }),
    fields.extend({ kind: z.literal("settings") }),
    z.object({ kind: z.literal("receive"), quantity: units.positive() }),
    z.object({ kind: z.literal("stop") }),
  ]),
});

/** Check both revisions and physical preparation in the journal's atomic write. */
export function applyStockCommand(
  state: AppData,
  command: z.infer<typeof stockCommand>,
  revision: string,
  at: string,
) {
  const { medicationId, previous, form, strengthMg, action } = command;
  const med = state.medications.find((item) => item.id === medicationId);
  if (!med)
    throw new ApiError(404, "This medication is no longer in the library.");
  if (
    action.kind !== "stop" &&
    (med.form !== form || med.strengthMg !== strengthMg)
  )
    throw new ApiError(
      409,
      "This preparation changed. Reopen stock and check its strength and unit.",
    );
  const records = state.stock ?? [];
  const current = records.find((item) => item.medicationId === medicationId);
  if ((current?.revision ?? null) !== previous)
    throw new ApiError(
      409,
      "Stock changed elsewhere. Reopen the stock form to use the latest count.",
    );
  const others = records.filter(
    (record) => record.medicationId !== medicationId,
  );
  if (action.kind === "stop") {
    state.stock = others;
    return;
  }
  // Older installed clients omit these settings. A recount from one of them
  // must not silently erase preferences saved in a newer client.
  const preferences =
    action.kind === "receive"
      ? {}
      : {
          capacity:
            action.capacity === undefined
              ? current?.form === form
                ? current.capacity
                : undefined
              : action.capacity,
          priority: action.priority ?? current?.priority ?? "standard",
          leadDays: action.leadDays ?? current?.leadDays ?? 0,
        };
  let next: StockRecord;
  if (action.kind === "count") {
    next = {
      ...fields.parse(action),
      ...preferences,
      medicationId,
      revision,
      countedAt: at,
      counted: action.quantity,
      form: med.form,
      strengthMg: med.strengthMg,
      received: 0,
    };
  } else {
    if (!current) throw new ApiError(400, "Record a physical count first.");
    if (
      action.kind === "receive" &&
      (current.form !== form || current.strengthMg !== strengthMg)
    )
      throw new ApiError(
        409,
        "Recount the changed preparation before adding a delivery.",
      );
    next =
      action.kind === "receive"
        ? {
            ...current,
            received: current.received + action.quantity,
            lastDelivery: { quantity: action.quantity, at },
            revision,
          }
        : { ...current, ...fields.parse(action), ...preferences, revision };
  }
  state.stock = [...others, next];
}
