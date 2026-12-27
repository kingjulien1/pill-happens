import { ArrowRight, LoaderCircle, Stamp } from "lucide-react";
import type { ComponentProps } from "react";
import styles from "./daily-check-in.module.css";

/** Both the parent check-in and its report review use the same inset seal. */
export function CheckInSubmitButton({
  label,
  detail,
  saving,
  ...props
}: ComponentProps<"button"> & {
  label: string;
  detail: string;
  saving?: boolean;
}) {
  return (
    <button
      type="button"
      {...props}
      className={styles.timelineCard}
      data-check-in-save
      data-check-in-launch
      data-dialog-primary-button
      aria-busy={saving || undefined}
    >
      <span className={styles.saveRow}>
        {saving ? (
          <LoaderCircle
            aria-hidden
            className={`${styles.saveMark} motion-safe:animate-spin`}
          />
        ) : (
          <Stamp aria-hidden className={styles.saveMark} strokeWidth={2.25} />
        )}
        <strong className={styles.saveTitle}>{label}</strong>
        <span className={styles.saveAside}>
          {!saving && <span className={styles.saveDetail}>· {detail}</span>}
          <ArrowRight className={styles.saveArrow} aria-hidden />
        </span>
      </span>
    </button>
  );
}
