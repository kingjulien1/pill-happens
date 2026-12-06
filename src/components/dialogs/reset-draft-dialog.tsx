"use client";

import { useId, useRef, type ComponentProps } from "react";
import { BookCheck, CornerUpLeft, RotateCcw } from "lucide-react";
import { SecondaryIntakeButton } from "@/components/buttons/secondary-intake-button";
import {
  DialogFooterButton,
  DialogFooterNavigation,
} from "./dialog-footer-navigation";
import { DraftMop } from "./draft-mop";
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
      headerIcon={<DraftMop />}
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
        <hr className={styles.separator} />
        <DialogFooterNavigation disabled={pending}>
          <DialogFooterButton
            ref={keepEditing}
            icon={CornerUpLeft}
            label="Keep Editing"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          />
        </DialogFooterNavigation>
        <SecondaryIntakeButton
          leadingIcon={RotateCcw}
          pending={pending}
          disabled={disabled}
          onClick={onConfirm}
        >
          {pending ? "Resetting…" : "Reset Draft"}
        </SecondaryIntakeButton>
      </div>
    </ThemedDialog>
  );
}
