import type { ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./intake-card.module.css";

/** Shared bottom-rim placement for the amount and optional saved lock timer. */
export function IntakeBorderTabs({
  quantity,
  children,
}: {
  quantity: number;
  children?: ReactNode;
}) {
  return (
    <span className={styles.borderTabs}>
      <span
        className={styles.borderTab}
        data-intake-quantity={quantity}
        title={`Amount taken: ${quantity}`}
        aria-hidden="true"
      >
        {quantity}
        <X aria-hidden="true" />
      </span>
      {children}
    </span>
  );
}
