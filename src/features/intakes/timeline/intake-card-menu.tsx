"use client";
import { Menu } from "@base-ui/react/menu";
import {
  BellOff,
  BrushCleaning,
  CopyPlus,
  PencilLine,
  Shredder,
} from "lucide-react";
import { useRef, type RefObject } from "react";
import { IconActionGroup } from "@/components/ui/icon-action-group";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import { isIntakeFormDraft } from "../lib/intake-form-draft";
import type { useCardHold } from "./use-card-hold";
import styles from "./intake-card-menu.module.css";

export type IntakeReview = "reset" | "delete";
export type IntakeCardAction = IntakeReview | "duplicate";
type Target =
  | {
      kind: "entry";
      id: string;
      canDuplicate: boolean;
      choose: (action?: IntakeCardAction) => void;
    }
  | { kind: "reminder"; dismiss: () => void };

const actions = [
  { label: "Edit", icon: PencilLine, action: undefined },
  { label: "Reset draft", icon: BrushCleaning, action: "reset" },
  { label: "Delete", icon: Shredder, action: "delete" },
  { label: "Duplicate", icon: CopyPlus, action: "duplicate" },
] as const;

/** A tooltip-shaped action menu. Base UI owns the horizontal menu semantics,
 * arrow positioning, viewport collisions, Escape and focus restoration. */
export function IntakeCardMenu({
  anchor,
  name,
  hold,
  target,
}: {
  anchor: RefObject<HTMLDivElement | null>;
  name: string;
  hold: ReturnType<typeof useCardHold>;
  target: Target;
}) {
  const transferred = useRef(false);
  return (
    <Menu.Root
      open={hold.phase === "open"}
      modal={false}
      orientation="horizontal"
      onOpenChange={(next, detail) => {
        if (next) {
          hold.open();
          return;
        }
        if (
          hold.openingGesture() &&
          (detail.reason === "outside-press" || detail.reason === "focus-out")
        ) {
          detail.cancel();
          return;
        }
        hold.close();
      }}
    >
      <Menu.Trigger className={styles.accessTrigger} aria-label={`Actions for ${name}`}>
        Actions
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          anchor={anchor}
          side="top"
          sideOffset={10}
          collisionPadding={8}
          className={styles.positioner}
        >
          <Menu.Popup
            render={<IconActionGroup density="compact" surface="floating" />}
            className={styles.menu}
            aria-label={`Actions for ${name}`}
            onClick={(e) => e.stopPropagation()}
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
            <Menu.Arrow className={styles.arrow} />
            <MenuActions
              target={target}
              select={(action) => {
                transferred.current = true;
                hold.close();
                if (target.kind === "entry") target.choose(action);
                else target.dismiss();
              }}
            />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** Mount the draft subscription only while the portalled action strip is visible. */
function MenuActions({
  target,
  select,
}: {
  target: Target;
  select: (action?: IntakeCardAction) => void;
}) {
  const { store } = useJournalWorkspace();
  const hasDraft = useWorkspaceSnapshot(
    store,
    (s) =>
      target.kind === "entry" &&
      isIntakeFormDraft(s.drafts[`intake:edit:${target.id}`]?.value),
  );
  return (
    <>
      {actions.map(({ label, icon: Icon, action }) => {
        const disabled =
          target.kind === "reminder" ||
          (action === "reset" && !hasDraft) ||
          (action === "duplicate" && !target.canDuplicate);
        return (
          <Menu.Item
            key={label}
            disabled={disabled}
            title={
              target.kind === "entry" && disabled
                ? action === "reset"
                  ? "No saved edits to reset"
                  : "Medication is unavailable for new intakes"
                : undefined
            }
            onClick={() => {
              if (!disabled) select(action);
            }}
          >
            <Icon aria-hidden />
            {label}
          </Menu.Item>
        );
      })}
      {target.kind === "reminder" && (
        <Menu.Item
          onClick={() => select()}
          title="Dismiss this reminder for this tracking day"
        >
          <BellOff aria-hidden />
          Dismiss
        </Menu.Item>
      )}
    </>
  );
}
