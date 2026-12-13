import { memo, useMemo } from "react";
import { IterationCcw } from "lucide-react";
import { doseMg, formatDose, toLocalInput, type Intake } from "@/lib/domain";
import styles from "./receipt-day-preview.module.css";

/** Order the saved snapshots by dose time, including the original when editing. */
export const ReceiptHistory = memo(function ReceiptHistory({
  entries,
  medicationId,
  medicationName,
  timezone,
  editingId,
}: {
  entries: Intake[];
  medicationId: string;
  medicationName: string;
  timezone: string;
  editingId?: string;
}) {
  const history = useMemo(
    () =>
      entries
        .filter((entry) => entry.medicationId === medicationId)
        .sort((a, b) => Date.parse(a.takenAt) - Date.parse(b.takenAt)),
    [entries, medicationId],
  );
  return (
    <div className={styles.history}>
      <p>
        Saved this day <span>· {medicationName}</span>
      </p>
      {history.length ? (
        <ol aria-label={`Saved intakes of ${medicationName}, earliest first`}>
          {history.map((entry) => (
            <li key={entry.id}>
              <time dateTime={entry.takenAt}>
                {toLocalInput(entry.takenAt, timezone).slice(-5)}
              </time>
              <span>{formatDose(doseMg(entry))} mg</span>
              {entry.id === editingId && <small>Editing</small>}
            </li>
          ))}
        </ol>
      ) : (
        <span>No entries yet</span>
      )}
    </div>
  );
});

function Reading({ count, mg }: { count: number; mg: number }) {
  return (
    <>
      <span>
        <b>{count}</b> {count === 1 ? "intake" : "intakes"}
      </span>{" "}
      <span>
        in total <b>{formatDose(mg)} mg</b>
      </span>
    </>
  );
}

export function ReceiptComparison({
  priorCount,
  priorMg,
  projectedCount,
  projectedMg,
}: {
  priorCount: number;
  priorMg: number;
  projectedCount: number;
  projectedMg: number;
}) {
  return (
    <div className={styles.comparison}>
      <div>
        <span className="sr-only">Currently saved: </span>
        <Reading count={priorCount} mg={priorMg} />
      </div>
      <IterationCcw aria-hidden="true" strokeWidth={3.86} />
      <div>
        <span className="sr-only">After saving: </span>
        <Reading count={projectedCount} mg={projectedMg} />
      </div>
    </div>
  );
}
