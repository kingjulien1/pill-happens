import { ArrowUp, X } from "lucide-react";
import { MedicationCardBase } from "@/features/medications/cards/medication-card-base";
import { IntakeRimBadge } from "@/components/ui/intake-rim-badge";
import cardStyles from "../timeline/intake-card.module.css";
import styles from "./intake-preview-skeleton.module.css";

export function IntakePreviewSkeleton({
  hint, id, color, icon, onChoose,
}: {
  hint: string;
  id: string;
  color?: string;
  icon?: string;
  onChoose: () => void;
}) {
  return (
    <div className={styles.preview} data-intake-preview-layout>
      <MedicationCardBase
        data-intake-card=""
        data-intake-preview-skeleton
        color={color ?? "tw-violet-300"}
        icon={icon}
        className={styles.pending}
        aria-label="Finish your intake preview"
        aria-describedby={id}
        onClick={onChoose}
        decoration={
          <span className={cardStyles.borderTabs} aria-hidden>
            <IntakeRimBadge icon={X} iconSide="end">—</IntakeRimBadge>
          </span>
        }
      >
        <span className={styles.fields} aria-hidden>
          <span className={styles.row}>
            <i className={styles.time} />
            <strong>Intake preview</strong>
            <ArrowUp />
          </span>
          <span className={styles.row}>
            <i className={styles.ingredient} />
            <i className={styles.calculation} />
            <i className={styles.dot} />
            <i className={styles.amount} />
          </span>
        </span>
      </MedicationCardBase>
      <small id={id}>{hint}</small>
    </div>
  );
}
