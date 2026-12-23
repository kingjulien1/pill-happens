"use client";

/** Entry points for logging a new intake and editing a saved one. Both mount
 * the shared intake form; the editor also coordinates confirmed deletion,
 * exit feedback and the undo receipt after its timeline card disappears.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "@/features/notifications/journal-toast";
import { intakeNotificationSnapshot } from "@/features/notifications/lib/notification-change-preview";
import { useJournalState } from "@/providers/journal-provider";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import {
  CONFIRMATION_PAUSE_MS,
  DELETE_EXIT_MS,
} from "@/components/dialogs/use-dialog-sweep-frame";
import { IntakeDeletionExit } from "./intake-deletion-exit";
import styles from "./intake-entry-dialogs.module.css";
import deletionStyles from "./intake-deletion-exit.module.css";
import { ThemedDialog } from "@/components/dialogs/themed-dialog";
import { IntakeDraftPicker } from "./intake-draft-picker";
import { reminderDraftKey } from "../lib/intake-reminders";
import { formatDay, formatDose, type AppData, type Intake } from "@/lib/domain";

// Form/catalog/editor code is loaded only when its dialog is opened.
const IntakeForm = dynamic(() =>
  import("./intake-form").then((module) => module.IntakeForm),
);

/** Edit a saved snapshot, optionally opening directly into reset or delete review. */
export function EntryEditor({
  entry,
  initialReview,
  close,
}: {
  initialReview?: "reset" | "delete";
  entry?: Intake;
  close: () => void;
}) {
  const { data, mutate } = useJournalState();
  const { store } = useJournalWorkspace();
  // A successful mutation immediately removes the source row from the timeline.
  // Retain only this editor's entry while its review closes and its sheet exits.
  const [deletion, setDeletion] = useState<{
    intake: Intake;
    data: AppData;
    phase: "pending" | "returning" | "settling" | "shredding";
  } | null>(null);
  const [editorOpen, setEditorOpen] = useState(true);
  const intake = deletion?.intake ?? entry;
  const mounted = useRef(false);
  const receipt = useRef<(() => void) | null>(null);
  const publish = useCallback(() => {
    const notify = receipt.current;
    receipt.current = null;
    notify?.();
  }, []);
  useEffect(() => {
    mounted.current = true;
    window.addEventListener("pagehide", publish);
    return () => {
      mounted.current = false;
      window.removeEventListener("pagehide", publish);
      publish();
    };
  }, [publish]);
  const afterReview = useCallback(() => {
    setDeletion((current) =>
      current?.phase === "returning"
        ? { ...current, phase: "settling" }
        : current,
    );
  }, []);
  useEffect(() => {
    if (deletion?.phase === "returning") {
      // A layout change can replace the review drawer during its native exit.
      const timer = setTimeout(afterReview, 950);
      return () => clearTimeout(timer);
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (deletion?.phase === "settling") {
      const timer = setTimeout(
        () => {
          setDeletion((current) =>
            current?.phase === "settling"
              ? { ...current, phase: "shredding" }
              : current,
          );
        },
        reduced ? 0 : CONFIRMATION_PAUSE_MS,
      );
      return () => clearTimeout(timer);
    }
    if (deletion?.phase !== "shredding") return;
    const timer = setTimeout(
      () => {
        close();
        publish();
      },
      reduced ? 175 : DELETE_EXIT_MS,
    );
    return () => clearTimeout(timer);
  }, [deletion?.phase, afterReview, close, publish]);
  useEffect(() => {
    if (intake) return;
    // A medication replacement can publish its new ID one frame after removing the old one.
    const frame = requestAnimationFrame(close);
    return () => cancelAnimationFrame(frame);
  }, [intake, close]);

  /** Hold the original record through the exit, and publish undo only after a
   * successful server mutation. A rejected delete returns to the editable form.
   */
  async function remove() {
    if (!intake || !data || deletion)
      throw new Error("This entry is no longer available to delete.");
    setDeletion({ intake, data, phase: "pending" });
    const beforePreview = intakeNotificationSnapshot(
      intake,
      data.medications.find((item) => item.id === intake.medicationId),
      data.settings.timezone,
    );
    let saved;
    try {
      saved = await mutate(`intakes/${intake.id}`, undefined, "DELETE", false);
    } catch (error) {
      if (mounted.current) setDeletion(null);
      throw error;
    }
    receipt.current = () => {
      store.clearDraft(`intake:edit:${intake.id}`);
      toast.success("Entry removed from your daily log.", {
        journalScope: saved.notificationScope,
        ...(saved.unchanged ? { variant: "unchanged" as const } : {}),
        heading: "Intake removed",
        details: {
          preview: { before: beforePreview },
          paragraphs: [
            "This intake has been removed. Its medication’s daily total and goal progress now reflect the remaining entries; the medication itself stays in your library.",
            "Undo restores this exact entry with its original quantity, time taken and notes.",
          ],
          facts: [
            { label: "Medication", value: intake.medicationName },
            {
              label: "Amount Removed",
              value: `${formatDose(intake.quantity)} × ${formatDose(intake.strengthMg)} mg`,
            },
          ],
          links: [{ label: "Daily Log", href: "/" }],
          footer: "Your other entries and medication settings are unchanged.",
        },
        ...(saved.undo
          ? {
              undo: {
                label: "Restore Entry",
                onUndo: saved.undo,
                receipt: saved.receipt,
              },
            }
          : {}),
      });
    };
    if (mounted.current) setDeletion({ intake, data, phase: "returning" });
    else publish();
  }
  if (!intake) return null;
  return (
    <ThemedDialog
      paletteClassName={styles.intakePalette}
      open={editorOpen}
      interactionLocked={Boolean(deletion)}
      surfaceClassName={
        deletion?.phase === "shredding" ? deletionStyles.shredding : undefined
      }
      returnFocus={
        deletion
          ? () => document.querySelector<HTMLElement>("[data-logged-intakes]")
          : undefined
      }
      onOpenChange={setEditorOpen}
      onOpenChangeComplete={(open) => {
        if (!open) close();
      }}
      scrollKey={`intake:edit:${intake.id}`}
      title="Edit Intake"
      headerVariant="intake"
      showFooterNavigation={false}
      context={intake.medicationName}
      contextDetail={
        <time dateTime={intake.takenAt}>
          {new Intl.DateTimeFormat("en-GB", {
            timeZone: data?.settings.timezone,
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
          }).format(new Date(intake.takenAt))}
        </time>
      }
      description="Adjust the medication, route or amount to match what you took. The date and time determine which tracking day this entry belongs to."
    >
      <IntakeForm
        initialReview={initialReview}
        intake={intake}
        deletionSnapshot={deletion?.data}
        onSaved={() => setEditorOpen(false)}
        onDelete={{ remove, afterReview }}
      />
      {deletion?.phase === "shredding" && <IntakeDeletionExit />}
    </ThemedDialog>
  );
}

/** Open a fresh, historical or reminder-backed form with its own restored draft. */
export function LogIntakeDialog({
  day,
  reminderId,
  historical = false,
  open,
  onClose,
}: {
  day: string;
  historical?: boolean;
  reminderId?: string;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <ThemedDialog
      paletteClassName={styles.intakePalette}
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      scrollKey={
        reminderId
          ? reminderDraftKey(reminderId, day)
          : `intake:new:${historical ? day : "today"}`
      }
      title={<span className="block truncate pe-2">Jot That Dose</span>}
      headerVariant="intake"
      showFooterNavigation={false}
      context={
        <time dateTime={day}>
          {formatDay(day, {
            weekday: "long",
            month: undefined,
            day: undefined,
          })}
        </time>
      }
      contextDetail={formatDay(day, { weekday: undefined, month: "long" })}
      description={
        historical
          ? "Choose the medication, route and amount for the intake you missed. Enter the time you took it so it appears on the correct tracking day."
          : "Choose your medication and how you took it, then enter the amount. If you’re logging later, adjust the date and time to match when you took it."
      }
    >
      {open && (reminderId ? (
        <IntakeForm key={reminderDraftKey(reminderId, day)} reminder={{ medicationId: reminderId, day }} onSaved={onClose} />
      ) : (
        <IntakeDraftPicker key={historical ? day : "today"} day={historical ? day : undefined}>
          {draftKey => <IntakeForm key={draftKey} draftKey={draftKey} initialDay={historical ? day : undefined} onSaved={onClose} />}
        </IntakeDraftPicker>
      ))}
    </ThemedDialog>
  );
}
