"use client";

import { Toggle } from "@/components/ui/toggle";
import { LibrarySummary } from "@/components/layout/library-summary";
import styles from "./medications-heading.module.css";

export type RotationFilter = "rotation" | "bench" | null;

export function MedicationListHeading({
  logged,
  activeCount,
  archivedCount,
  filter,
  onFilter,
}: {
  logged: number;
  activeCount: number;
  archivedCount: number;
  filter: RotationFilter;
  onFilter?: (filter: RotationFilter) => void;
}) {
  return (
    <LibrarySummary
      title={
        <>
          <strong>{logged.toLocaleString("en")}</strong> logged so far
        </>
      }
      value={
        onFilter && (
          <div
            className={styles.statusSummary}
            role="group"
            aria-label="Filter medications by rotation"
          >
            {(["rotation", "bench"] as const).map((key) => (
              <Toggle
                key={key}
                size="sm"
                pressed={filter === key}
                onPressedChange={(pressed) => onFilter(pressed ? key : null)}
                aria-controls="medication-library-list"
                data-rotation-filter={key}
              >
                {key === "rotation" ? "In rotation" : "Benched"}
              </Toggle>
            ))}
          </div>
        )
      }
      detail={
        <span className={styles.kitCounts}>
          <strong>{activeCount + archivedCount}</strong> Medications
          <span className={styles.benchCount}>
            {" "}
            · <strong>{archivedCount}</strong> benched
          </span>
        </span>
      }
      detailValue={<>{activeCount} in rotation</>}
    />
  );
}
