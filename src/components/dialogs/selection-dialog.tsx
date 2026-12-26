"use client";

import type { ReactNode, RefObject } from "react";
import { ResponsiveDialog, ResponsiveDialogSurface } from "./responsive-dialog";
import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import themed from "./themed-dialog.module.css";
import styles from "./selection-dialog.module.css";

/** Single-choice surface. The caller owns the value and keeps the popup mounted
 * through its exit so keyboard and touch dismissal restore the trigger's focus. */
export function SelectionDialog({
  open,
  onClose,
  onExited,
  trigger,
  title,
  description,
  descriptionClassName,
  controls,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onExited: () => void;
  trigger: RefObject<HTMLButtonElement | null>;
  title: string;
  description: string;
  descriptionClassName?: string;
  controls?: ReactNode;
  children: ReactNode;
}) {
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      onOpenChangeComplete={(next) => {
        if (!next) onExited();
      }}
    >
      <ResponsiveDialogSurface
        finalFocus={trigger}
        desktopWidth="31rem"
        maxHeight="min(84dvh, 44rem)"
        className={`${themed.themed} ${themed.goalPalette} ${styles.surface}`}
        closeLabel="Close selection"
      >
        <header className={styles.heading}>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className={descriptionClassName}>{description}</DialogDescription>
        </header>
        {controls}
        <div className={styles.list} data-dialog-scroll>
          {children}
        </div>
      </ResponsiveDialogSurface>
    </ResponsiveDialog>
  );
}
