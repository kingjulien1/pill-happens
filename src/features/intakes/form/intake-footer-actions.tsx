"use client";

import { useId, useRef, useState } from "react";
import { Tooltip } from "@base-ui/react/tooltip";
import { BrushCleaning, Shredder } from "lucide-react";
import navigation from "@/components/dialogs/dialog-footer-navigation.module.css";
import styles from "./intake-footer-actions.module.css";

const actions = {
  reset: {
    label: "Reset Draft",
    Icon: BrushCleaning,
    hint: "Discard your unsaved changes.",
    tone: navigation.top,
  },
  delete: {
    label: "Delete Intake",
    Icon: Shredder,
    hint: "Remove this saved intake.",
    tone: navigation.close,
  },
};

export function useFooterGuide() {
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [handle] = useState(() => Tooltip.createHandle());
  return { button, id, handle };
}

type ActionProps = {
  action: keyof typeof actions;
  guide: ReturnType<typeof useFooterGuide>;
  disabled: boolean;
};

export function FooterActionTile({
  action,
  guide: { button: buttonRef, handle, id },
  disabled,
  reviewing,
  onReview,
}: ActionProps & { reviewing: boolean; onReview: () => void }) {
  const { label, Icon, hint, tone } = actions[action];
  return (
    <Tooltip.Root handle={handle} disabled={disabled || reviewing}>
      <Tooltip.Trigger
        id={id}
        ref={buttonRef}
        render={(props, state) => (
          <button
            {...props}
            type="button"
            disabled={disabled}
            aria-describedby={state.open ? `${id}-hint` : undefined}
          />
        )}
        className={`${navigation.labeledControl} ${navigation.control} ${tone} ${styles.action}`}
        data-reset-tool={action === "reset" ? "" : undefined}
        delay={240}
        aria-haspopup="dialog"
        aria-expanded={reviewing}
        onClick={onReview}
      >
        <span className={navigation.face} aria-hidden="true">
          <Icon />
        </span>
        <span className={styles.label}>{label}</span>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner
          side="top"
          align="center"
          sideOffset={8}
          collisionPadding={8}
          className={styles.positioner}
        >
          <Tooltip.Popup id={`${id}-hint`} role="tooltip" className={styles.hint}>
            {hint}
            <Tooltip.Arrow className={styles.pointer} />
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function FooterActionLink({ action, guide, disabled }: ActionProps) {
  return (
    <button
      type="button"
      className={styles.inlineLink}
      disabled={disabled}
      onClick={() => {
        guide.button.current?.focus({ preventScroll: true });
        guide.button.current?.scrollIntoView({ block: "nearest" });
        guide.handle.open(guide.id);
      }}
    >
      {actions[action].label}
    </button>
  );
}
