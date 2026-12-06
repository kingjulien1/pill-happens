"use client";

import { useEffect, useRef, type ReactNode, type Ref } from "react";
import { ArrowUpToLine, PanelsTopLeft, X, type LucideIcon } from "lucide-react";
import { DialogClose } from "@/components/ui/dialog";
import styles from "./dialog-footer-navigation.module.css";

export function DialogFooterButton({
  ref,
  icon: Icon,
  label,
  onClick,
  disabled = false,
}: {
  ref?: Ref<HTMLButtonElement>;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      ref={ref}
      type="button"
      className={`${styles.labeledControl} ${styles.control} ${styles.top}`}
      onClick={onClick}
      disabled={disabled}
    >
      <span className={styles.face} aria-hidden="true">
        <Icon />
      </span>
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
        className={`${styles.labeledControl} ${styles.control} ${styles.close}`}
        aria-label="Close dialog"
        title="Close dialog"
        disabled={disabled}
      >
        <span className={styles.face} aria-hidden="true">
          <PanelsTopLeft className={styles.window} />
          <X className={styles.cross} />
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
