import type { Intake } from "@/lib/domain";
import { intervalText } from "@/features/timing-rules/timing-rules";
import { formatIntakeGap } from "../lib/intake-context";
import styles from "./intake-section-context.module.css";

/** Compact, read-only checks beside the controls they help explain. */
export function IntakeSectionContext({
  kind,
  previous,
  takenAt,
  hasMedication,
}: {
  kind: "medication" | "timing";
  previous?: Intake;
  takenAt: string;
  hasMedication: boolean;
}) {
  if (kind === "timing") {
    const elapsed =
      previous && takenAt
        ? formatIntakeGap(previous.takenAt, takenAt)
        : undefined;
    const fallback = !hasMedication
      ? "Select a medication"
      : !takenAt
        ? "Set a valid time"
        : "No prior log";
    return (
      <span className={styles.context} data-intake-section-context="timing">
        <span className={styles.value}>
          <strong>{elapsed ?? fallback}</strong>
        </span>
        {elapsed && (
          <>
            <span className={styles.divider} aria-hidden="true" />
            <span className={styles.medicationLabel}>Since prior log</span>
          </>
        )}
      </span>
    );
  }
  const sincePrior = previous
    ? Date.parse(takenAt) - Date.parse(previous.takenAt)
    : NaN;
  if (!hasMedication) return null;
  return (
    <span className={styles.priorLog} data-intake-section-context="medication">
      {sincePrior >= 0 ? (
        <>
          Prior log{" "}
          <b>
            {sincePrior < 60_000
              ? "<1m"
              : intervalText(Math.floor(sincePrior / 60_000))}
          </b>{" "}
          ago
        </>
      ) : (
        "No prior log"
      )}
    </span>
  );
}
