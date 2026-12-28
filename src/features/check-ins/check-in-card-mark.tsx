import type { ReactNode } from "react";
import styles from "./daily-check-in.module.css";

/** Keep the artwork tile and its clearance identical on both sides of the dialog. */
export function CheckInCardMark({ children }: { children: ReactNode }) {
  return (
    <span className="intake-card-focus" aria-hidden="true">
      <span className={`intake-card-mark ${styles.periodIcon}`}>
        {children}
      </span>
    </span>
  );
}
