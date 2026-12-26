"use client";

import { Archive, Repeat2 } from "lucide-react";
import { Toggle } from "@/components/ui/toggle";
import { LibrarySummary } from "@/components/layout/library-summary";
import styles from "./medications-heading.module.css";

export type RotationFilter = "rotation" | "bench";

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
            <Toggle size="sm" variant="outline" aria-label="Show benched medications"
              pressed={filter === "bench"} onPressedChange={pressed => onFilter(pressed ? "bench" : "rotation")}
              aria-controls="medication-library-list" data-rotation-filter={filter}>
              {filter === "bench" ? <Archive aria-hidden /> : <Repeat2 aria-hidden />}
              {filter === "bench" ? "Benched" : "In rotation"}
            </Toggle>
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
