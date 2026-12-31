import { ArrowRight, LoaderCircle, Stamp } from "lucide-react";
import type { ComponentProps } from "react";
import { CheckInCardMark } from "./check-in-card-mark";
import styles from "./daily-check-in.module.css";

/** Both the parent check-in and its report review use the same inset seal. */
export function CheckInSubmitButton({
  label,
  detail,
  saving,
  className,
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
      className={[styles.timelineCard, className].filter(Boolean).join(" ")}
      data-check-in-save
      data-check-in-launch
      data-dialog-primary-button
      aria-busy={saving || undefined}
    >
      <span className="intake-card-content">
        <CheckInCardMark>
          {saving ? (
            <LoaderCircle className="motion-safe:animate-spin" />
          ) : (
            <Stamp strokeWidth={2.25} />
          )}
        </CheckInCardMark>
        <span className={styles.saveCopy}>
          <strong className={styles.morningTitle}>{label}</strong>
          {!saving && <span className={styles.saveDetail}>{detail}</span>}
        </span>
        <ArrowRight className={styles.saveArrow} aria-hidden />
      </span>
    </button>
  );
}
