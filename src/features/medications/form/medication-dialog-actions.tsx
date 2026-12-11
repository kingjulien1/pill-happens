"use client";

import { DraftResetTarget } from "@/components/dialogs/draft-reset-target";
import { DialogErrorPanel } from "@/components/dialogs/dialog-error-panel";
import { ResetDraftDialog } from "@/components/dialogs/reset-draft-dialog";
import { DialogResetSweep } from "@/components/dialogs/dialog-reset-sweep";
import { useContext, useEffect, useId, useRef, useState } from "react";
import { ActionIcon } from "@/components/icons/action-icon";
import { Button } from "@/components/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogSurface,
} from "@/components/dialogs/responsive-dialog";
import { ResponsiveDialogHeader } from "@/components/dialogs/responsive-dialog-header";
import { DialogClose } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import closeStyles from "@/components/dialogs/dialog-close.module.css";
import styles from "./medication-dialog-actions.module.css";

type Confirmation = "reset" | "status";

/** Header actions share the form's existing draft through guarded callbacks. */
export function MedicationDialogActions({
  medicationName,
  draftName,
  resetDisabled,
  archiveDisabled = false,
  archived = false,
  onReset,
  onArchive,
}: {
  medicationName: string;
  draftName?: string;
  resetDisabled: boolean;
  archiveDisabled?: boolean;
  archived?: boolean;
  onReset: () => boolean;
  onArchive?: () => Promise<boolean>;
}) {
  const sweep = useContext(DialogResetSweep);
  const groupRef = useRef<HTMLSpanElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmationId = useId();
  const activeTrigger = useRef<HTMLElement | null>(null);
  const focusClose = useRef(false);
  const mounted = useRef(true);
  const pendingRef = useRef(false);
  const [confirmation, setConfirmation] = useState<Confirmation>("reset");
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reset = confirmation === "reset";
  const action = archived ? "Return to rotation" : "Bench medication";
  const statusIcon = archived ? "restore" : "archive";
  const name = medicationName.trim() || "this medication";

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  function requestConfirmation(next: Confirmation, trigger: HTMLElement) {
    if (pendingRef.current) return;
    activeTrigger.current = trigger;
    focusClose.current = false;
    setError(null);
    setConfirmation(next);
    setOpen(true);
  }

  function returnFocus() {
    const trigger = activeTrigger.current;
    if (
      !focusClose.current &&
      trigger?.isConnected &&
      !trigger.matches(":disabled, [aria-disabled='true']")
    )
      return trigger;

    // Reset clears its draft and disables its own trigger; Close stays usable.
    const close = groupRef.current
      ?.closest("[data-dialog-surface]")
      ?.querySelector<HTMLElement>("[data-modal-close]");
    return close?.isConnected ? close : false;
  }

  async function confirmAction() {
    if (pendingRef.current || !open) return;
    if (reset ? resetDisabled : archiveDisabled || !onArchive) return;

    pendingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const succeeded = reset ? onReset() : await onArchive!();
      if (!mounted.current) return;
      if (succeeded) {
        focusClose.current = reset;
        if (reset) sweep?.begin();
        setOpen(false);
      } else
        setError(
          reset
            ? "This draft is no longer available to reset. Your saved medication has not changed."
            : "The medication status could not be changed. Your medication and draft are still available; try again.",
        );
    } catch {
      if (!mounted.current) return;
      setError(
        reset
          ? "The draft could not be reset. Keep editing or try again."
          : "The medication status could not be changed. Keep editing or try again.",
      );
    } finally {
      pendingRef.current = false;
      if (mounted.current) setPending(false);
    }
  }

  return (
    <span
      ref={groupRef}
      className={styles.group}
      data-medication-dialog-actions
    >
      <DraftResetTarget><Button
        type="button"
        variant="ghost"
        size="icon"
        rim={false}
        className={cn(closeStyles.control, closeStyles.medicationControl)}
        data-dialog-corner="medication"
        data-medication-reset-action
        disabled={resetDisabled || pending}
        aria-label="Reset Draft"
        aria-haspopup="dialog"
        aria-expanded={open && reset}
        aria-controls={confirmationId}
        title="Reset Draft"
        onClick={(event) => requestConfirmation("reset", event.currentTarget)}
      >
        <ActionIcon name="retry" />
      </Button></DraftResetTarget>
      {onArchive && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          rim={false}
          className={cn(closeStyles.control, closeStyles.medicationControl)}
          data-dialog-corner="medication"
          data-medication-archive-action
          disabled={archiveDisabled || pending}
          aria-label={archived ? "Return to rotation" : "Bench medication"}
          aria-haspopup="dialog"
          aria-expanded={open && !reset}
          aria-controls={confirmationId}
          title={archived ? "Return to rotation" : "Bench medication"}
          onClick={(event) =>
            requestConfirmation("status", event.currentTarget)
          }
        >
          <ActionIcon name={statusIcon} />
        </Button>
      )}
      {reset ? (
        <ResetDraftDialog
          id={confirmationId}
          open={open}
          onOpenChange={(next) => {
            if (!pendingRef.current) setOpen(next);
          }}
          onOpenChangeComplete={(next) => {
            if (!next && focusClose.current) sweep?.reveal();
          }}
          returnFocus={returnFocus}
          title={draftName?.trim() || onArchive
            ? `Reset the medication draft for ${draftName?.trim() || name}?`
            : "Reset this new medication draft?"}
          description={onArchive
            ? "Discard your unfinished changes and return to the medication’s saved settings. Choose Keep Editing to continue with your draft."
            : "Clear the details you’ve entered and return to a fresh medication form. Choose Keep Editing to keep your work."}
          resetDetail={
            onArchive
              ? "The name, strength, usual amount and appearance return to the saved medication’s settings."
              : "The name clears and the strength, usual amount and appearance return to their starting values."
          }
          keptDetail="Your medication list and the doses already recorded in your journal stay as saved."
          disabled={resetDisabled}
          pending={pending}
          error={error}
          onConfirm={confirmAction}
        />
      ) : (
        <ResponsiveDialog
          open={open}
          disablePointerDismissal={pending}
          onOpenChange={(open, details) => {
            if (!open && pendingRef.current) {
              details.cancel();
              return;
            }
            if (!open) {
              setOpen(false);
              setError(null);
            }
          }}
        >
          <ResponsiveDialogSurface
            id={confirmationId}
            role="alertdialog"
            closeDisabled={pending}
            closeLabel="Close medication confirmation"
            data-interaction-locked={pending ? "" : undefined}
            initialFocus={cancelRef}
            finalFocus={returnFocus}
            className={styles.confirmation}
            data-medication-confirmation={archived ? "restore" : "archive"}
            aria-busy={pending || undefined}
          >
            <div className={styles.confirmScroll} data-dialog-scroll>
              <ResponsiveDialogHeader
                title={
                  archived ? "Return to Rotation?" : "Bench This Medication?"
                }
                description={
                  archived ? (
                    <>
                      Return <strong>{name}</strong> to your rotation so it can
                      be selected for new intakes. Its details, past entries and
                      any unsaved draft stay available.
                    </>
                  ) : (
                    <>
                      Move <strong>{name}</strong> to the bench and hide it from
                      the selector for new intakes. Past entries and this form’s
                      unsaved draft stay available.
                    </>
                  )
                }
              />

              {error && (
                <DialogErrorPanel
                  title="Couldn’t change medication status"
                  message={error}
                />
              )}
              <div className={styles.footer}>
                <DialogClose
                  disabled={pending}
                  render={
                    <Button
                      ref={cancelRef}
                      type="button"
                      variant="outline"
                      disabled={pending}
                      className={styles.action}
                      data-medication-confirm-cancel
                    />
                  }
                >
                  Keep Editing
                </DialogClose>
                <Button
                  type="button"
                  pending={pending}
                  disabled={archiveDisabled || !onArchive}
                  className={styles.action}
                  onClick={() => void confirmAction()}
                  data-medication-confirm-action
                >
                  <ActionIcon
                    name={pending ? "loading" : statusIcon}
                    className={cn("size-3.5", pending && styles.spinner)}
                  />
                  {pending ? "Working…" : action}
                </Button>
              </div>
            </div>
          </ResponsiveDialogSurface>
        </ResponsiveDialog>
      )}
    </span>
  );
}
