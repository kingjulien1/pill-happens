"use client";
import { Archive, Repeat2 } from "lucide-react";
import { Toggle } from "@/components/ui/toggle";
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
  const benched = filter === "bench";
  return (
    <header className={styles.heading}>
      <div>
        <h2>Medication index</h2>
        <p>
          {activeCount} in rotation · {archivedCount} benched ·{" "}
          {logged.toLocaleString("en")} all-time {logged === 1 ? "log" : "logs"}
        </p>
      </div>
      {onFilter && (
        <Toggle
          size="sm"
          variant="outline"
          aria-label="Show benched medications"
          pressed={benched}
          onPressedChange={(pressed) =>
            onFilter(pressed ? "bench" : "rotation")
          }
          aria-controls="medication-library-list"
          data-rotation-filter={filter}
        >
          {benched ? <Archive aria-hidden /> : <Repeat2 aria-hidden />}
          {benched ? "Benched" : "In rotation"}
        </Toggle>
      )}
    </header>
  );
}
