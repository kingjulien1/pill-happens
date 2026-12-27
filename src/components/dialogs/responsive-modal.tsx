"use client";

import {
  memo,
  useImperativeHandle,
  type ComponentProps,
  type Ref,
  type ReactNode,
} from "react";
import { ResponsiveDialog, ResponsiveDialogSurface } from "./responsive-dialog";
import { DialogFooterNavigation } from "./dialog-footer-navigation";
import { ResponsiveDialogHeader } from "./responsive-dialog-header";
import { cn } from "@/lib/utils";
import { useDialogScrollMemory } from "./use-dialog-scroll-memory";
import type { PublicDialogScrollKey } from "@/lib/dialog-scroll-memory";
import styles from "./responsive-modal.module.css";
import {
  DialogResetSweep,
  DialogSweepVeil,
  useDialogResetSweep,
} from "./dialog-reset-sweep";

export type DialogScrollControls = { save: () => void };
// Callers often release their form or selected record as soon as open becomes
// false. Keep the last painted subtree until Base UI finishes the native exit.
const ExitContent = memo(
  function ExitContent({ children }: { open: boolean; children: ReactNode }) {
    return children;
  },
  (previous, next) =>
    !next.open || (previous.open && previous.children === next.children),
);

/** Standard form dialog with a shared header, one scrolling pane, optional
 * footer navigation and guarded draft transitions. Use ResponsiveDialogSurface
 * directly for workspaces that own their scrolling and header layout. */
export function ResponsiveModal({
  open,
  onOpenChange,
  onOpenChangeComplete,
  surfaceClassName,
  id,
  initialFocus,
  desktopWidth,
  maxHeight,
  swipeRegion,
  closeLabel,
  leadingAction,
  interactionLocked = false,
  showFooterNavigation = true,
  role = "dialog",
  title,
  headerVariant,
  headerIcon,
  headerActions,
  headerLead,
  context,
  contextDetail,
  headerSeparator,
  description,
  scrollKey,
  publicScrollKey,
  restoreScroll = true,
  returnFocus,
  scrollControlsRef,
  children,
}: Pick<
  ComponentProps<typeof ResponsiveDialogSurface>,
  | "desktopWidth"
  | "maxHeight"
  | "swipeRegion"
  | "closeLabel"
  | "leadingAction"
  | "id"
  | "initialFocus"
> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  surfaceClassName?: string;
  interactionLocked?: boolean;
  showFooterNavigation?: boolean;
  role?: "dialog" | "alertdialog";
  title: ReactNode;
  headerVariant?: "medication" | "check-in" | "intake";
  /** Decorative artwork to the left of the title and context, above the description. */
  headerIcon?: ReactNode;
  /** Native header controls share the close button’s action rail. */
  headerActions?: ReactNode;
  headerLead?: ReactNode;
  context?: ReactNode;
  contextDetail?: ReactNode;
  headerSeparator?: boolean;
  description?: string;
  scrollKey?: string;
  publicScrollKey?: PublicDialogScrollKey;
  /** Pane positions are local to this opening; new popups always start at the top. */
  restoreScroll?: boolean;
  returnFocus?: ComponentProps<typeof ResponsiveDialogSurface>["finalFocus"];
  scrollControlsRef?: Ref<DialogScrollControls>;
  children: React.ReactNode;
}) {
  const { setScrollElement, save: saveScroll } =
    useDialogScrollMemory<HTMLDivElement>({
      open,
      scrollKey,
      publicScrollKey,
      restorePosition: restoreScroll,
    });
  useImperativeHandle(scrollControlsRef, () => ({ save: saveScroll }), [
    saveScroll,
  ]);
  const { phase, controls } = useDialogResetSweep();
  const locked = interactionLocked || Boolean(phase);
  const changeOpen = (next: boolean, details: { cancel: () => void }) => {
    if (locked) {
      details.cancel();
      return;
    }
    if (!next) saveScroll();
    onOpenChange(next);
  };
  const intake = headerVariant === "intake";
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={changeOpen}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <ResponsiveDialogSurface
        className={cn(
          styles.surface,
          (intake || headerVariant === "check-in") && styles.checkInSurface,
          intake && styles.intakeSurface,
          surfaceClassName,
        )}
        data-reset-phase={phase ?? undefined}
        aria-busy={locked || undefined}
        data-interaction-locked={locked ? "" : undefined}
        role={role}
        id={id}
        initialFocus={initialFocus}
        finalFocus={returnFocus}
        closeDisabled={locked}
        closeLabel={closeLabel}
        leadingAction={leadingAction}
        desktopWidth={desktopWidth}
        maxHeight={maxHeight}
        swipeRegion={swipeRegion}
      >
        <ExitContent open={open}>
          <div
            ref={setScrollElement}
            data-dialog-scroll
            inert={locked}
            className={styles.scrollBody}
          >
            <DialogResetSweep.Provider value={controls}>
              {headerLead}
              <ResponsiveDialogHeader
                title={title}
                icon={headerIcon}
                variant={headerVariant}
                context={context}
                detail={contextDetail}
                description={description}
                actions={headerActions}
                separator={headerSeparator}
              />
              <div className={styles.body} data-modal-body>
                {children}
                {showFooterNavigation && role !== "alertdialog" && (
                  <DialogFooterNavigation />
                )}
              </div>
            </DialogResetSweep.Provider>
          </div>
        </ExitContent>
        {phase && <DialogSweepVeil phase={phase} />}
      </ResponsiveDialogSurface>
    </ResponsiveDialog>
  );
}
