"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import { useState, type ReactElement } from "react";
import styles from "@/features/intakes/form/intake-footer-actions.module.css";

/** Keep pointer-initiated focus from the restored notice equivalent to keyboard focus. */
export function DraftResetTarget({
  children,
  hint = "Discard your unsaved changes.",
}: {
  children: ReactElement;
  hint?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip.Root open={open} onOpenChange={setOpen}>
      <Tooltip.Trigger
        data-reset-tool=""
        render={children}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      />
      <Tooltip.Portal>
        <Tooltip.Positioner
          side="top"
          sideOffset={6}
          collisionPadding={8}
          className={styles.positioner}
        >
          <Tooltip.Popup className={styles.hint}>{hint}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
