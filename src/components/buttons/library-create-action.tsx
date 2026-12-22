import type { MouseEventHandler, Ref } from "react";
import { MedicationActionButton } from "@/features/medications/medication-action-button";
import styles from "./intake-launch-button.module.css";
import { PageActionDock } from "@/components/layout/page-action-dock";

/** Library create actions share the medication dock, single label and caption. */
export function LibraryCreateAction({
  label,
  note,
  onClick,
  buttonRef,
}: {
  label: string;
  note: string;
  onClick: MouseEventHandler<HTMLButtonElement>;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <PageActionDock label={label}>
      <div className="intake-action-content pointer-events-auto gap-0!">
        <div className="intake-action-shell">
          <MedicationActionButton
            intent="add"
            label={label}
            ref={buttonRef}
            onClick={onClick}
          />
        </div>
        <p className={styles.encouragement} title={note}>{note}</p>
      </div>
    </PageActionDock>
  );
}
