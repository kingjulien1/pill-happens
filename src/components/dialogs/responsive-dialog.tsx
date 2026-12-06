"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { DialogCornerClose } from "./dialog-corner-close";
import closeStyles from "./dialog-close.module.css";

const desktopQuery = "(min-width: 768px)";
let mediaQuery: MediaQueryList | undefined;
const layoutQuery = () => (mediaQuery ??= window.matchMedia(desktopQuery));
const subscribe = (notify: () => void) => {
  const media = layoutQuery();
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
const getDesktop = () => layoutQuery().matches;
const getServerDesktop = () => false;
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
  const desktop = useSyncExternalStore(subscribe, getDesktop, getServerDesktop);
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
  swipeRegion,
  desktopWidth,
  maxHeight,
  style,
  ...props
}: SurfaceProps) {
  const desktop = useContext(DesktopLayout);
  const close = (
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
        {close}
      </DialogContent>
    );
  }
  return (
    <DrawerContent
      {...props}
      style={size}
      swipeRegion={swipeRegion}
      corner={close}
    >
      {children}
    </DrawerContent>
  );
}
