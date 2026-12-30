"use client";

import { Popover } from "@base-ui/react/popover";
import { useId, useRef, type RefObject } from "react";
import styles from "./reset-draft-dialog.module.css";

/** An anchored confirmation within the owning editor's focus scope. */
export function ResetDraftDialog({
  id,
  open,
  onOpenChange,
  anchor,
  title,
  detail,
  pending = false,
  disabled = false,
  error,
  onConfirm,
}: {
  id?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchor: RefObject<HTMLElement | null>;
  title: string;
  detail?: string;
  pending?: boolean;
  disabled?: boolean;
  error?: string | null;
  onConfirm: () => void;
}) {
  const titleId = useId();
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Popover.Root
      open={open}
      modal="trap-focus"
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
      }}
    >
      <Popover.Portal>
        <Popover.Positioner
          anchor={anchor}
          side="top"
          sideOffset={7}
          collisionPadding={10}
          className={styles.positioner}
        >
          <Popover.Popup
            id={id}
            role="alertdialog"
            aria-labelledby={titleId}
            initialFocus={cancel}
            finalFocus={() =>
              anchor.current?.isConnected &&
              !anchor.current.matches(":disabled")
                ? anchor.current
                : false
            }
            className={styles.bubble}
            data-reset-review
          >
            <strong id={titleId}>{title}</strong>
            {detail && <p>{detail}</p>}
            {error && <p role="alert">{error}</p>}
            <div className={styles.actions}>
              <Popover.Close ref={cancel} disabled={pending}>
                Keep editing
              </Popover.Close>
              <button
                type="button"
                disabled={disabled || pending}
                onClick={onConfirm}
              >
                {pending ? "Resetting…" : "Reset draft"}
              </button>
            </div>
            <Popover.Arrow className={styles.arrow} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
