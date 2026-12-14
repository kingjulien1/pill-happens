import { memo, useMemo } from "react";
import { IterationCcw } from "lucide-react";
import { formatDose, type AppData, type Intake } from "@/lib/domain";
import { IntakeCardGroup } from "../timeline/intake-card-group";
import { TimelineTimingRules } from "@/features/timing-rules/timing-status";
import styles from "./receipt-day-preview.module.css";

/** One local showcase stack for the selected medication and tracking day. */
export const ReceiptHistory = memo(function ReceiptHistory({
  entries,
  medicationId,
  day,
  data,
}: {
  entries: Intake[];
  medicationId: string;
  day: string;
  data: AppData;
}) {
  const group = useMemo(
    () => ({
      id: `review-${day}-${medicationId}`,
      entries: entries
        .filter((entry) => entry.medicationId === medicationId)
        .sort((a, b) => Date.parse(b.takenAt) - Date.parse(a.takenAt)),
    }),
    [day, entries, medicationId],
  );
  if (!group.entries.length) return null;
  return (
    <TimelineTimingRules data={data}>
      <div className="intake-timeline" data-receipt-history>
        <IntakeCardGroup
          key={group.id}
          group={group}
          medications={data.medications}
          day={day}
          timeZone={data.settings.timezone}
        />
      </div>
    </TimelineTimingRules>
  );
});

function Reading({ count, mg }: { count: number; mg: number }) {
  return (
    <>
      <span>
        <b>{count}</b> {count === 1 ? "Intake" : "Intakes"}
      </span>{" "}
      <span>
        with <b>{formatDose(mg)} mg</b> total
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
