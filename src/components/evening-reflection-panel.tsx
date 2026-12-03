import type { ReactNode } from "react";
import { DialogSubsection } from "./check-in-section";
import styles from "./evening-reflection-panel.module.css";

export function EveningReflectionPanel({
  kind,
  headingId,
  title,
  icon,
  detail,
  description,
  children,
}: {
  kind: "feelings" | "ratings";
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
        data-reflection-panel={kind}
        data-mood-library={kind === "feelings" ? "" : undefined}
        data-evening-day-ratings={kind === "ratings" ? "" : undefined}
        data-check-in-section={kind === "feelings" ? "mood" : undefined}
        aria-labelledby={headingId}
      >
        {children}
      </section>
    </DialogSubsection>
  );
}
