import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./timing-status.module.css";

/** Shared visual language for the saved lock and the draft's projected balance. */
export function TimingStatusLine({
  active,
  compact,
  children,
}: {
  active: boolean;
  compact?: boolean;
  children: ReactNode;
}) {
  const Icon = active ? LockKeyhole : LockKeyholeOpen;
  return (
    <div
      className={styles.statusLine}
      data-active={active}
      data-compact={compact || undefined}
    >
      <Icon aria-hidden="true" />
      {children}
    </div>
  );
}
