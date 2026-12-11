"use client";

import {
  useEffect,
  useRef,
  type ReactNode,
  type Ref,
  type ComponentProps,
} from "react";
import { ArrowUpToLine, PanelsTopLeft, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { DialogClose } from "@/components/ui/dialog";
import styles from "./dialog-footer-navigation.module.css";

/** Contextual actions carry the window-and-badge treatment; the two
 * navigation controls have a single glyph in the same frame. */
export function DialogFooterActionFace({
  icon: Icon,
  className = "",
}: {
  icon: LucideIcon;
  className?: string;
}) {
  return (
    <span className={`${styles.face} ${className}`} aria-hidden="true">
      <PanelsTopLeft className={styles.window} />
      <Icon className={styles.badge} />
    </span>
  );
}

export function DialogFooterLink({
  icon,
  children,
  ...props
}: Pick<ComponentProps<typeof Link>, "href" | "onNavigate" | "children"> & {
  icon: LucideIcon;
}) {
  return (
    <Link {...props} className={styles.actionControl}>
      <DialogFooterActionFace icon={icon} />
      <span>{children}</span>
    </Link>
  );
}

export function DialogFooterButton({
  ref,
  icon: Icon,
  label,
  onClick,
  disabled = false,
  ...buttonProps
}: ComponentProps<"button"> & {
  ref?: Ref<HTMLButtonElement>;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      {...buttonProps}
      ref={ref}
      type="button"
      className={styles.actionControl}
      onClick={onClick}
      disabled={disabled}
    >
      <DialogFooterActionFace icon={Icon} />
      <span>{label}</span>
    </button>
  );
}

export function DialogFooterNavigation({
  children,
  disabled = false,
  fadeUntilBottom = false,
}: {
  children?: ReactNode;
  disabled?: boolean;
  fadeUntilBottom?: boolean;
}) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = row.current;
    const scroller = element?.closest<HTMLElement>("[data-dialog-scroll]");
    if (!fadeUntilBottom || !element || !scroller) return;

    const update = () => {
      const remaining =
        scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
      element.toggleAttribute("data-at-bottom", remaining <= 1);
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    const form = element.closest("form");
    if (form) observer.observe(form);
    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", update);
      element.removeAttribute("data-at-bottom");
    };
  }, [fadeUntilBottom]);
  return (
    <div
      ref={row}
      className={children ? `${styles.row} ${styles.withActions}` : styles.row}
      data-dialog-footer-navigation
      data-fade-until-bottom={fadeUntilBottom || undefined}
    >
      <DialogClose
        type="button"
        className={`${styles.labeledControl} ${styles.control} ${styles.top}`}
        aria-label="Close dialog"
        title="Close dialog"
        disabled={disabled}
      >
        <span className={styles.face} aria-hidden="true">
          <X className={styles.arrow} />
        </span>
        <span>Close</span>
      </DialogClose>
      {children}
      <button
        type="button"
        className={`${styles.labeledControl} ${styles.control} ${styles.top}`}
        aria-label="Back to top"
        title="Back to top"
        disabled={disabled}
        onClick={(event) => {
          const button = event.currentTarget;
          const surface = button.closest<HTMLElement>("[data-dialog-surface]");
          if (!surface) return;
          const scroller =
            button.closest<HTMLElement>(
              "[data-dialog-scroll], [data-writing-scroll]",
            ) ?? surface;
          const title = surface.querySelector<HTMLElement>(
            '[data-slot="dialog-title"], [data-slot="drawer-title"]',
          );
          title?.focus({ preventScroll: true });
          scroller.scrollTo({
            top: 0,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
        }}
      >
        <span className={styles.face} aria-hidden="true">
          <ArrowUpToLine className={styles.arrow} />
        </span>
        <span>To Top</span>
      </button>
    </div>
  );
}
