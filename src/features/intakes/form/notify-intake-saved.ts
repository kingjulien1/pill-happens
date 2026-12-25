import { toast } from "@/features/notifications/journal-toast";
import {
  intakeNotificationSnapshot,
  savedNotificationRecord,
} from "@/features/notifications/lib/notification-change-preview";
import { dayKey, totalsForDay, type AppData, type Intake } from "@/lib/domain";
import type { JournalMutationResult } from "@/providers/journal-provider";

import { confirmedIntakeReview } from "../lib/intake-day-review";
import { intakeRuleLabel, type TimingRule } from "@/features/timing-rules/timing-rules";

/** Build a receipt from the acknowledged server snapshot. Edits and medication
 * replacements have different identities and must offer the matching Undo action.
 */
export function notifyIntakeSaved({
  saved,
  data,
  intake,
  timestamp,
  medicationId,
  timingRule,
}: {
  saved: JournalMutationResult;
  data: AppData;
  intake?: Intake;
  timestamp: string;
  medicationId: string;
  timingRule?: TimingRule;
}) {
  const savedDay = dayKey(timestamp, data.settings.timezone);
  const savedId =
    saved.intakeChange?.id ??
    saved.entityId ??
    (intake && saved.data.intakes.some((entry) => entry.id === intake.id)
      ? intake.id
      : undefined);
  const savedEntry = savedNotificationRecord(
    data.intakes,
    saved.data.intakes,
    savedId,
  );
  // A medication switch replaces the original record atomically. Its new ID,
  // receipt and notification all belong to the newly created intake.
  const previousEntry = saved.intakeChange?.before ?? intake;
  const updated = Boolean(previousEntry && savedEntry?.id === previousEntry.id);
  const replaced = Boolean(previousEntry && !updated && savedEntry);
  const before =
    updated && previousEntry
      ? intakeNotificationSnapshot(
          previousEntry,
          data.medications.find(
            (item) => item.id === previousEntry.medicationId,
          ),
          data.settings.timezone,
        )
      : undefined;
  const preview = savedEntry
    ? {
        before,
        after: {
          ...intakeNotificationSnapshot(
            savedEntry,
            saved.data.medications.find(
              (item) => item.id === savedEntry.medicationId,
            ),
            saved.data.settings.timezone,
            totalsForDay(
              saved.data,
              dayKey(savedEntry.takenAt, saved.data.settings.timezone),
            ).find((total) => total.medicationId === savedEntry.medicationId),
          ),
          ...confirmedIntakeReview(saved.data, savedEntry, timingRule),
        },
        medicationChanged:
          updated && previousEntry
            ? previousEntry.medicationId !== savedEntry.medicationId
            : undefined,
      }
    : undefined;
  const subject = timingRule ?? { scope: "medication" as const, target: savedEntry?.medicationId ?? medicationId };
  toast.success(
    updated
      ? "Your entry is updated and back in place."
      : "Intake saved. A little more awareness, nicely logged.",
    {
      journalScope: saved.notificationScope,
      heading: updated ? "Intake updated" : "Intake saved",
      variant: saved.unchanged
        ? "unchanged"
        : updated
          ? undefined
          : "intake-saved",
      details: {
        preview,
        paragraphs: preview
          ? undefined
          : ["Your intake was saved."],
        goalCheckIn: {
          scope: subject.scope,
          target: subject.target,
          day: savedEntry ? dayKey(savedEntry.takenAt, saved.data.settings.timezone) : savedDay,
          label: subject.scope === "medication" && savedEntry ? savedEntry.medicationName : intakeRuleLabel(subject, saved.data.medications),
        },
        links: [
          {
            label: "Medication",
            href: `/medications?medication=${encodeURIComponent(medicationId)}`,
          },
        ],
        footer: replaced
          ? "New medication, new entry. Undo restores the original intake and removes this replacement."
          : updated
            ? "Undo restores the previous saved values. Your other entries stay as they are."
            : undefined,
      },
      undo: saved.undo
        ? {
            label: updated
              ? "Undo Edit"
              : replaced
                ? "Undo Replacement"
                : "Undo Intake",
            onUndo: saved.undo,
            receipt: saved.receipt,
          }
        : undefined,
    },
  );
}
