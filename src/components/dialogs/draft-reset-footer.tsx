"use client";

import {
  useContext,
  useRef,
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { DraftStatus } from "@/providers/journal-drafts";
import type { Intake } from "@/lib/domain";
import {
  ReviewTitle,
  ReviewDetails,
  ReviewButton,
} from "./entry-action-review";
import reviewStyles from "./entry-action-review.module.css";
import {
  FooterActionTile,
  FooterActionLink,
  useFooterGuide,
} from "@/features/intakes/form/intake-footer-actions";
import { ResetDraftDialog } from "./reset-draft-dialog";
import { ResponsiveModal } from "./responsive-modal";
import { DialogFooterNavigation } from "./dialog-footer-navigation";
import { DialogResetSweep } from "./dialog-reset-sweep";
import { DialogErrorPanel } from "./dialog-error-panel";
import tools from "@/features/intakes/form/intake-footer-actions.module.css";
import styles from "./draft-reset-footer.module.css";

export type IntakeDeletionActions = {
  remove: () => Promise<void>;
  afterReview: () => void;
};

export function DraftResetFooter({
  saveLabel,
  initialReview,
  renderDraftStatus,
  additionalAction,
  resetTitle,
  resetDetail,
  draft,
  canReset,
  busy,
  onReset,
  prepareReset,
  afterReset,
  onReviewChange,
  deletion,
  fadeActionsUntilBottom = false,
}: {
  initialReview?: "reset" | "delete";
  saveLabel: string;
  renderDraftStatus?: () => ReactNode;
  additionalAction?: ReactNode;
  resetTitle: string;
  resetDetail: string;
  draft: Pick<
    ComponentProps<typeof DraftStatus>,
    "hasDraft" | "restored" | "status" | "copy"
  >;
  canReset: boolean;
  busy: boolean;
  onReset: () => void;
  afterReset?: () => void;
  prepareReset?: () => Promise<unknown>;
  onReviewChange?: (reviewing: boolean) => void;
  deletion?: IntakeDeletionActions & { intake: Intake; timezone: string };
  fadeActionsUntilBottom?: boolean;
}) {
  const { hasDraft } = draft;
  const durable = draft.status === "saved";
  const resetGuide = useFooterGuide();
  const deleteGuide = useFooterGuide();
  const [selected, setSelected] = useState<"reset" | "delete">(
    initialReview ?? "reset",
  );
  const [review, setReview] = useState(() =>
    initialReview === "delete"
      ? Boolean(deletion)
      : initialReview === "reset" && canReset,
  );
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const applyingRef = useRef(false);
  const confirmed = useRef(false);
  const sweep = useContext(DialogResetSweep);
  const removing = selected === "delete" && Boolean(deletion);
  const button = removing ? deleteGuide.button : resetGuide.button;
  const directReview = useRef(initialReview === "reset" && canReset);
  useEffect(() => {
    if (!directReview.current) return;
    const frame = requestAnimationFrame(() => {
      directReview.current = false;
      resetGuide.button.current?.scrollIntoView({
        block: "center",
        behavior: "instant",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [resetGuide.button]);
  const unavailable = busy || (!removing && !canReset);
  const resetProps = {
    action: "reset" as const,
    guide: resetGuide,
    disabled: busy || !canReset,
    reviewing: review && !removing,
    onReview: () => openReview("reset"),
  };
  const deleteProps = {
    action: "delete" as const,
    guide: deleteGuide,
    disabled: busy,
    reviewing: review && removing,
    onReview: () => openReview("delete"),
  };
  function openReview(action: "reset" | "delete") {
    if (
      busy ||
      (action === "reset" ? !canReset : !deletion) ||
      applyingRef.current
    )
      return;
    resetGuide.handle.close();
    if (deletion) deleteGuide.handle.close();
    setSelected(action);
    setError("");
    confirmed.current = false;
    if (action === "reset") onReviewChange?.(true);
    setReview(true);
  }
  function cancel() {
    if (applyingRef.current || confirmed.current) return;
    onReviewChange?.(false);
    setReview(false);
  }
  async function confirm() {
    if (!review || unavailable || applyingRef.current || confirmed.current)
      return;
    applyingRef.current = true;
    setApplying(true);
    try {
      if (removing && deletion) {
        await deletion.remove();
      } else {
        await prepareReset?.();
        const clear = () => {
          onReset();
          onReviewChange?.(false);
        };
        if (sweep && button.current?.isConnected)
          sweep.begin(clear, afterReset);
        else {
          clear();
          afterReset?.();
        }
      }
      confirmed.current = true;
      setReview(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : removing
            ? "The intake could not be deleted. Try again."
            : "The draft could not be reset. Try again.",
      );
    } finally {
      applyingRef.current = false;
      setApplying(false);
    }
  }
  const reviewDialog = {
    open: review,
    onOpenChange(next: boolean) {
      if (!next) cancel();
    },
    onOpenChangeComplete(open: boolean) {
      if (open || !confirmed.current) return;
      confirmed.current = false;
      if (removing) deletion?.afterReview();
    },
    returnFocus: () =>
      button.current?.disabled
        ? (button.current.form?.querySelector<HTMLElement>(
            'button[type="submit"]',
          ) ?? null)
        : button.current,
  };
  return (
    <>
      {renderDraftStatus ? (
        renderDraftStatus()
      ) : (
        <DraftStatus
          {...draft}
          onShowReset={() => {
            if (busy || !canReset) return;
            resetGuide.button.current?.focus({ preventScroll: true });
            resetGuide.button.current?.scrollIntoView({ block: "nearest" });
            openReview("reset");
          }}
        />
      )}
      <div className={styles.footer} data-draft-reset-footer>
        <DialogFooterNavigation fadeUntilBottom={fadeActionsUntilBottom}>
          <div className={tools.tools} role="group" aria-label="Draft actions">
            {additionalAction}
            <FooterActionTile {...resetProps} />
            {deletion && <FooterActionTile {...deleteProps} />}
          </div>
        </DialogFooterNavigation>
        <div className={styles.notes}>
          <p className={styles.help}>
            {renderDraftStatus ? (
              deletion ? (
                "Save Edits updates the original entry in your daily log."
              ) : (
                "Only saved intakes count toward your daily totals."
              )
            ) : deletion ? (
              <>
                Save Edits to keep changes, <FooterActionLink {...resetProps} />{" "}
                to discard them, or <FooterActionLink {...deleteProps} /> to
                remove this entry.
              </>
            ) : (
              <>
                {hasDraft && durable
                  ? "Your device kept these unfinished changes."
                  : hasDraft
                    ? "Your unfinished changes are here for this visit."
                    : "This device keeps your unfinished changes while you edit."}{" "}
                Choose {saveLabel} to keep them, or{" "}
                <FooterActionLink {...resetProps} /> to discard them.
              </>
            )}
          </p>
        </div>
        {removing && deletion ? (
          <ResponsiveModal
            {...reviewDialog}
            showFooterNavigation={false}
            surfaceClassName={reviewStyles.sheet}
            role="alertdialog"
            title={<ReviewTitle />}
            description="Remove one dose from this day’s total."
          >
            <div className={reviewStyles.body} data-delete-review>
              <ReviewDetails
                intake={deletion.intake}
                timezone={deletion.timezone}
              />
              {error && (
                <DialogErrorPanel
                  title="Couldn’t delete this intake"
                  message={error}
                />
              )}
              <div className={reviewStyles.buttons}>
                <ReviewButton
                  action="keep"
                  disabled={applying}
                  onClick={cancel}
                >
                  Keep editing
                </ReviewButton>
                <ReviewButton
                  action="delete"
                  disabled={unavailable || applying}
                  onClick={confirm}
                >
                  {applying ? "Deleting…" : "Delete Intake"}
                </ReviewButton>
              </div>
            </div>
          </ResponsiveModal>
        ) : (
          <ResetDraftDialog
            open={review}
            onOpenChange={reviewDialog.onOpenChange}
            anchor={resetGuide.button}
            title={resetTitle}
            detail={resetDetail}
            disabled={unavailable}
            pending={applying}
            error={error}
            onConfirm={confirm}
          />
        )}
      </div>
    </>
  );
}
