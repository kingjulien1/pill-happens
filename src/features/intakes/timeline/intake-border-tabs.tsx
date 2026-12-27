import { CompactBadge } from "@/components/ui/compact-badge";
import { IntakeRimBadge } from "@/components/ui/intake-rim-badge";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./intake-card.module.css";

/** Shared bottom-rim placement for the amount and optional saved lock timer. */
export function IntakeBorderTabs({
  quantity,
  draft = false,
  children,
}: {
  quantity: number;
  draft?: boolean;
  children?: ReactNode;
}) {
  return (
    <>
      {draft && (
        <CompactBadge className={styles.draftTab}>
          Draft/Unsaved Log
        </CompactBadge>
      )}
      <span className={styles.borderTabs}>
        <IntakeRimBadge
          icon={X}
          iconSide="end"
          data-intake-quantity={quantity}
          title={`Amount taken: ${quantity}`}
          aria-hidden="true"
        >
          {quantity}
        </IntakeRimBadge>
        {children}
      </span>
    </>
  );
}
