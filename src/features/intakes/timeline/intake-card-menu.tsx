"use client";

import { Menu } from "@base-ui/react/menu";
import { BrushCleaning, Clock3, PencilLine, Shredder } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type RefObject,
  type PointerEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { DialogFooterActionFace } from "@/components/dialogs/dialog-footer-navigation";
import navigation from "@/components/dialogs/dialog-footer-navigation.module.css";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import { isIntakeFormDraft } from "../lib/intake-form-draft";
import styles from "./intake-card-menu.module.css";

export type IntakeReview = "reset" | "delete";

export function useCardHold(enabled: boolean) {
  const [phase, setPhase] = useState<"idle" | "holding" | "open">("idle");
  const cleanup = useRef<(() => void) | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => () => cleanup.current?.(), [enabled]);

  function open() {
    cleanup.current?.();
    suppressClick.current = true;
    setPhase("open");
  }
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!enabled || event.button !== 0 || !event.isPrimary) return;
    cleanup.current?.();
    suppressClick.current = false;
    const { pointerId, clientX, clientY } = event;
    const surface = event.currentTarget;
    const touch = event.pointerType === "touch";
    const begin = window.setTimeout(() => setPhase("holding"), 150);
    const finish = window.setTimeout(() => {
      open();
      if (touch) {
        // Suppress the compatibility mouse press that would dismiss the new menu.
        const end = (e: TouchEvent) => {
          if (e.cancelable) e.preventDefault();
          cleanup.current?.();
        };
        surface.addEventListener("touchend", end, { passive: false });
        surface.addEventListener("touchcancel", end);
        cleanup.current = () => {
          surface.removeEventListener("touchend", end);
          surface.removeEventListener("touchcancel", end);
          cleanup.current = null;
        };
      }
    }, 1000);
    function cancel() {
      cleanup.current?.();
      setPhase("idle");
    }
    function release(e: globalThis.PointerEvent) {
      if (e.pointerId === pointerId) cancel();
    }
    function move(e: globalThis.PointerEvent) {
      if (
        e.pointerId === pointerId &&
        Math.hypot(e.clientX - clientX, e.clientY - clientY) > 9
      ) {
        suppressClick.current = true;
        cancel();
      }
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", cancel);
    window.addEventListener("scroll", cancel, true);
    cleanup.current = () => {
      clearTimeout(begin);
      clearTimeout(finish);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("scroll", cancel, true);
      cleanup.current = null;
    };
  }
  return {
    phase: enabled ? phase : "idle",
    close: () => setPhase("idle"),
    handlers: {
      onPointerDown: pointerDown,
      onClickCapture(event: MouseEvent) {
        if (suppressClick.current && event.detail !== 0) {
          event.preventDefault();
          event.stopPropagation();
          suppressClick.current = false;
        }
      },
      onContextMenu(event: MouseEvent) {
        if (!enabled) return;
        event.preventDefault();
        // Touch browsers can emit contextmenu before our full hold has elapsed.
        if (!cleanup.current) open();
      },
      onKeyDown(event: KeyboardEvent) {
        if (
          enabled &&
          (event.key === "ContextMenu" ||
            (event.shiftKey && event.key === "F10"))
        ) {
          event.preventDefault();
          open();
        }
      },
    },
  };
}

export function IntakeCardMenu({
  anchor,
  entryId,
  name,
  summary,
  open,
  close,
  choose,
}: {
  anchor: RefObject<HTMLDivElement | null>;
  entryId: string;
  name: string;
  summary: string;
  open: boolean;
  close: () => void;
  choose: (review?: IntakeReview) => void;
}) {
  const { store } = useJournalWorkspace();
  const transferred = useRef(false);
  const hasDraft =
    open &&
    isIntakeFormDraft(
      store.getSnapshot().drafts[`intake:edit:${entryId}`]?.value,
    );
  return (
    <Menu.Root
      open={open}
      modal={false}
      orientation="horizontal"
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <Menu.Portal>
        <Menu.Positioner
          anchor={anchor}
          side="top"
          sideOffset={9}
          collisionPadding={8}
          className={styles.positioner}
        >
          <Menu.Popup
            className={styles.menu}
            onClick={(event) => event.stopPropagation()}
            aria-label={`Actions for ${name}`}
            finalFocus={() => {
              if (transferred.current) {
                transferred.current = false;
                return false;
              }
              return anchor.current?.querySelector<HTMLElement>(
                "[data-intake-card-action]",
              );
            }}
          >
            <div className={styles.meta}>
              <strong>{name}</strong>
              <span>
                <Clock3 aria-hidden="true" />
                {summary}
              </span>
            </div>
            <div className={styles.actions}>
              {(
                [
                  ["Edit", PencilLine, undefined],
                  ["Reset draft", BrushCleaning, "reset"],
                  ["Delete", Shredder, "delete"],
                ] as const
              ).map(([label, icon, review]) => (
                <Menu.Item
                  key={label}
                  disabled={review === "reset" && !hasDraft}
                  className={navigation.actionControl}
                  title={
                    review === "reset" && !hasDraft
                      ? "No saved edits to reset"
                      : undefined
                  }
                  onClick={() => {
                    transferred.current = true;
                    close();
                    choose(review);
                  }}
                >
                  <DialogFooterActionFace icon={icon} />
                  {label}
                </Menu.Item>
              ))}
            </div>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
