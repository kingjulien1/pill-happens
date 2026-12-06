import type { ReactNode } from "react";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import styles from "./evening-reflection-panel.module.css";

export function EveningReflectionPanel({
  headingId,
  title,
  icon,
  detail,
  description,
  children,
}: {
  headingId: string;
  title: string;
  icon: ReactNode;
  detail: ReactNode;
  description: string;
  children: ReactNode;
}) {
  return (
    <DialogSubsection
      caption={
        <>
          {icon}
          {title}
        </>
      }
      headingId={headingId}
      detail={detail}
      description={description}
    >
      <section
        className={styles.panel}
        data-reflection-panel="feelings"
        data-mood-library
        data-check-in-section="mood"
        aria-labelledby={headingId}
      >
        {children}
      </section>
    </DialogSubsection>
  );
}
