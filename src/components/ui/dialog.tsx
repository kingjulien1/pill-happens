"use client";

import * as React from "react";
import {
  getPageEntryReadiness,
  getServerPageEntryReadiness,
  subscribePageEntryReadiness,
} from "@/lib/navigation/page-entry-readiness";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import surfaceStyles from "@/components/dialogs/dialog-surface.module.css";
import { useDialogOpeningFocus } from "@/components/dialogs/use-dialog-opening-focus";

function Dialog({ modal = true, ...props }: DialogPrimitive.Root.Props) {
  const entryReady = React.useSyncExternalStore(
    subscribePageEntryReadiness,
    getPageEntryReadiness,
    getServerPageEntryReadiness,
  );
  return (
    <DialogPrimitive.Root
      data-slot="dialog"
      modal={modal}
      {...props}
      open={props.open === true && !entryReady ? false : props.open}
    />
  );
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 touch-none dialog-backdrop ease-[cubic-bezier(0.22,0.8,0.2,1)] duration-[135ms] data-open:duration-160 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className,
      )}
      {...props}
    />
  );
}

function DialogContent({
  ref,
  initialFocus,
  className,
  children,
  ...props
}: DialogPrimitive.Popup.Props) {
  const { ref: popupRef, initialFocus: focusAtStart } = useDialogOpeningFocus(
    ref,
    initialFocus,
  );
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        data-dialog-surface
        className={cn(
          "fixed top-1/2 left-1/2 z-50 flex flex-col w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overscroll-contain rounded-[var(--dialog-radius-surface)] bg-popover text-sm text-popover-foreground ring-1 ring-foreground/10 ease-[cubic-bezier(0.22,0.8,0.2,1)] duration-[135ms] outline-none sm:max-w-sm data-open:duration-160 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-[0.975] data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-[0.975]",
          surfaceStyles.surface,
          className,
        )}
        {...props}
        ref={popupRef}
        initialFocus={focusAtStart}
      >
        {children}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-[var(--dialog-radius-surface)] border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-base leading-none font-medium", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
