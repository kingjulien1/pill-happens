import { ArrowUp, Pill } from "lucide-react";
import styles from "./intake-preview-skeleton.module.css";

export function IntakePreviewSkeleton({
  hint,
  id,
  onChoose,
}: {
  hint: string;
  id: string;
  onChoose: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.pending}
      onClick={onChoose}
      data-intake-preview-skeleton
    >
      <Pill aria-hidden="true" />
      <span>
        <strong>Finish your preview</strong>
        <small id={id}>{hint}</small>
      </span>
      <ArrowUp aria-hidden="true" />
    </button>
  );
}
