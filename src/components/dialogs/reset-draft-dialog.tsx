"use client";

import { useId, useRef, type ComponentProps } from "react";
import { BookCheck, CornerUpLeft, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogErrorPanel } from "./dialog-error-panel";
import { DialogSubsection } from "./dialog-subsection";
import { ThemedDialog } from "./themed-dialog";
import styles from "./reset-draft-dialog.module.css";

type ResetDraftDialogProps = Pick<
  ComponentProps<typeof ThemedDialog>,
  "id" | "open" | "onOpenChange" | "onOpenChangeComplete" | "returnFocus"
> & {
  context: string;
  detail?: string;
  resetDetail: string;
  keptDetail: string;
  pending: boolean;
  disabled: boolean;
  error?: string | null;
  onConfirm: () => void;
};

/** A preview of the owning form's reset. The form controls persistence and the
 * transition back to editing. Opening or dismissing the preview changes no data. */
export function ResetDraftDialog({
  context,
  detail,
  resetDetail,
  keptDetail,
  pending,
  disabled,
  error,
  onConfirm,
  onOpenChange,
  ...dialog
}: ResetDraftDialogProps) {
  const sectionId = useId();
  const keepEditing = useRef<HTMLButtonElement>(null);

  return (
    <ThemedDialog
      {...dialog}
      onOpenChange={onOpenChange}
      role="alertdialog"
      paletteClassName={styles.palette}
      headerVariant="check-in"
      headerSeparator
      title={
        <>
          Reset this <span className={styles.draft}>draft</span>?
        </>
      }
      context={context}
      contextDetail={detail}
      description="Resetting discards your unfinished edits and returns you to the form. Those edits can’t be recovered after a reset. Choose Keep editing to pick up exactly where you left off."
      closeLabel="Close reset confirmation"
      initialFocus={keepEditing}
      interactionLocked={pending}
      showFooterNavigation={false}
    >
      <div className={styles.content} data-reset-review>
        <DialogSubsection caption="After reset" headingId={sectionId}>
          <dl className={styles.preview} aria-labelledby={sectionId}>
            <div>
              <dt>
                <RotateCcw aria-hidden="true" /> Back in the form
              </dt>
              <dd>{resetDetail}</dd>
            </div>
            <div>
              <dt>
                <BookCheck aria-hidden="true" /> Kept in your journal
              </dt>
              <dd>{keptDetail}</dd>
            </div>
          </dl>
        </DialogSubsection>
        {error && (
          <DialogErrorPanel title="Couldn’t reset the draft" message={error} />
        )}
        <div className={styles.actions}>
          <Button
            ref={keepEditing}
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            <CornerUpLeft aria-hidden="true" /> Keep editing
          </Button>
          <Button
            type="button"
            className={styles.reset}
            pending={pending}
            disabled={disabled}
            onClick={onConfirm}
          >
            <RotateCcw aria-hidden="true" />{" "}
            {pending ? "Resetting…" : "Reset Draft"}
          </Button>
        </div>
      </div>
    </ThemedDialog>
  );
}
