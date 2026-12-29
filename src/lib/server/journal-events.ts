import { z } from "zod";
import { toLocalInput, type AppData } from "@/lib/domain";
import { eventKinds, observations } from "@/features/events/event";
import { ApiError } from "./api-error";

const fields = z
  .object({
    kind: z.enum(eventKinds),
    optionId: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/).optional(),
    day: z.iso.date(),
    time: z.union([
      z.literal(""),
      z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    ]),
    intensity: z.number().int().min(1).max(10).nullable(),
    disruption: z.number().int().min(1).max(10).nullish(),
    supportLevel: z.number().int().min(1).max(10).nullish(),
    durationMinutes: z.number().int().positive().max(5256000).nullable(),
    ongoing: z.boolean(),
    source: z.enum(["direct", "notes"]),
    title: z.string().max(120),
    observations: z.array(z.enum(observations)).max(observations.length),
    context: z.string().max(2000),
    impact: z.string().max(2000),
    support: z.string().max(2000),
    followUp: z.string().max(2000),
    note: z.string().max(16000),
  })
  .refine(
    (value) => !value.ongoing || value.durationMinutes === null,
    "Ongoing events have no final duration yet.",
  );
const id = z.uuid();
export const eventCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), id, fields }),
  z.object({
    action: z.literal("update"),
    id,
    fields,
    revision: z.iso.datetime(),
  }),
  z.object({ action: z.literal("delete"), id, revision: z.iso.datetime() }),
]);

export function applyEventCommand(
  state: AppData,
  command: z.infer<typeof eventCommand>,
  now: Date,
) {
  const entries = state.events ?? [];
  const existing = entries.find((entry) => entry.id === command.id);
  if (command.action !== "delete") {
    const localNow = toLocalInput(now, state.settings.timezone);
    const { day, time } = command.fields;
    if (day > localNow.slice(0, 10) || (time && day + "T" + time > localNow))
      throw new ApiError(
        400,
        "Choose an event date and time in the past or present.",
      );
  }
  if (command.action === "create") {
    if (existing) {
      // A lost response can safely be retried without recording a second event.
      if (
        Object.entries(command.fields).every(
          ([key, value]) =>
            JSON.stringify(existing[key as keyof typeof existing]) ===
            JSON.stringify(value),
        )
      )
        return;
      throw new ApiError(
        409,
        "An event with this ID already exists. Reopen it to edit.",
      );
    }
    if (entries.length >= 10000)
      throw new ApiError(400, "The event journal has reached its entry limit.");
    state.events = [
      ...entries,
      {
        ...command.fields,
        id: command.id,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    ];
    return;
  }
  if (!existing || existing.updatedAt !== command.revision)
    throw new ApiError(
      409,
      "This event changed on another device. Refresh the journal and reopen it.",
    );
  if (command.action === "delete")
    state.events = entries.filter((entry) => entry.id !== command.id);
  else
    Object.assign(existing, command.fields, {
      updatedAt: new Date(
        Math.max(now.getTime(), Date.parse(existing.updatedAt) + 1),
      ).toISOString(),
    });
}
