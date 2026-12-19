"use client";

import styles from "./medications-heading.module.css";

export type RotationFilter = "rotation" | "bench" | null;

export function MedicationListHeading({
  count,
  activeCount,
  archivedCount,
  filter,
  onFilter,
}: {
  count: number;
  activeCount: number;
  archivedCount: number;
  filter: RotationFilter;
  onFilter: (filter: RotationFilter) => void;
}) {
  return (
    <div className={styles.listHeading} data-medications-list-heading>
      <h2 className={styles.listTitle}>
        <strong className={styles.listCount}>{count}</strong>{" "}
        {count === 1 ? "Medication" : "Medications"}
      </h2>
      <div
        className={styles.statusSummary}
        role="group"
        aria-label="Filter medications by rotation"
        data-medications-status-summary
      >
        {(["rotation", "bench"] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            aria-controls="medication-library-list"
            data-rotation-filter={key}
            onClick={() => onFilter(filter === key ? null : key)}
          >
            <strong>{key === "rotation" ? activeCount : archivedCount}</strong>
            {key === "rotation" ? "In rotation" : "Benched"}
          </button>
        ))}
      </div>
    </div>
  );
}
