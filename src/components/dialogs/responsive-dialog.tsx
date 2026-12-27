"use client";

import { createMediaQueryHook } from "@/hooks/use-media-query";

import {
  createContext,
  useContext,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { DialogCornerButton, DialogCornerClose } from "./dialog-corner-close";
import closeStyles from "./dialog-close.module.css";

const useDesktopDialog = createMediaQueryHook("(min-width: 768px)");
const DesktopLayout = createContext(false);

type RootProps = Pick<
  ComponentProps<typeof Dialog>,
  "disablePointerDismissal" | "onOpenChangeComplete"
> & {
  open: boolean;
  onOpenChange?: (open: boolean, details: { cancel(): void }) => void;
  children: ReactNode;
};

/** One modal focus boundary. Mobile uses Base UI's swipeable sheet and desktop
 * uses its centered dialog. Trigger, close, title and description share Base UI's
 * dialog context in both layouts, including when a second dialog is nested. */
export function ResponsiveDialog({ children, ...props }: RootProps) {
  const desktop = useDesktopDialog();
  return (
    <DesktopLayout.Provider value={desktop}>
      {desktop ? (
        <Dialog {...props}>{children}</Dialog>
      ) : (
        <Drawer {...props} showSwipeHandle>
          {children}
        </Drawer>
      )}
    </DesktopLayout.Provider>
  );
}

type SurfaceProps = Omit<ComponentProps<"div">, "className" | "children"> &
  Pick<ComponentProps<typeof DialogContent>, "initialFocus" | "finalFocus"> & {
    className?: string;
    children: ReactNode;
    closeLabel?: string;
    closeDisabled?: boolean;
    /** Optional peer to Close, anchored to the opposite corner outside the scroller. */
    leadingAction?: { label: string; icon: ReactNode; onClick: ComponentProps<"button">["onClick"] };
    /** Disable when the header renders its own close action. */
    showCornerClose?: boolean;
    /** Fraction of sheet height that can start a downward dismissal. */
    swipeRegion?: number;
    /** Override the centered dialog width or either layout's height limit. */
    desktopWidth?: CSSProperties["maxWidth"];
    maxHeight?: CSSProperties["maxHeight"];
  };

/** Padding belongs to the content. The surface owns the handle, glass, motion
 * and corner control, which stays outside all content scroll containers. */
export function ResponsiveDialogSurface({
  children,
  closeLabel = "Close",
  closeDisabled,
  leadingAction,
  showCornerClose = true,
  swipeRegion,
  desktopWidth,
  maxHeight,
  style,
  ...props
}: SurfaceProps) {
  const desktop = useContext(DesktopLayout);
  const close = showCornerClose && (
    <DialogClose
      disabled={closeDisabled}
      render={
        <DialogCornerClose
          aria-label={closeLabel}
          title={closeLabel}
          className={closeStyles.defaultPosition}
          data-modal-close
        />
      }
    />
  );
  const corners = (
    <>
      {leadingAction && <DialogCornerButton
        className={closeStyles.leadingPosition}
        aria-label={leadingAction.label} title={leadingAction.label}
        onClick={leadingAction.onClick} disabled={closeDisabled}
      >{leadingAction.icon}</DialogCornerButton>}
      {close}
    </>
  );
  const size =
    desktopWidth != null || maxHeight != null
      ? {
          ...style,
          maxWidth: desktop
            ? (desktopWidth ?? style?.maxWidth)
            : style?.maxWidth,
          maxHeight: maxHeight ?? style?.maxHeight,
        }
      : style;

  if (desktop) {
    return (
      <DialogContent {...props} style={size}>
        {children}
        {corners}
      </DialogContent>
    );
  }
  return (
    <DrawerContent
      {...props}
      style={size}
      swipeRegion={swipeRegion}
      corner={corners}
    >
      {children}
    </DrawerContent>
  );
}
