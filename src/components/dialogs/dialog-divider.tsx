import type { Ref } from "react";
import type { LucideIcon } from "lucide-react";
import styles from "./dialog-divider.module.css";

export function DialogDivider({
  icon: Icon,
  tone = "journal",
  ref,
}: {
  icon: LucideIcon;
  tone?: "journal" | "morning" | "evening";
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div ref={ref} className={styles.divider} data-tone={tone} role="separator">
      <Icon aria-hidden />
    </div>
  );
}
