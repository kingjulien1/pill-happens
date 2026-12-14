import { useMemo, type ReactNode } from "react";
import { IterationCcw, X } from "lucide-react";
import { formatDose, type AppData, type Intake } from "@/lib/domain";
import { IntakeCardGroup } from "../timeline/intake-card-group";
import { TimelineTimingRules } from "@/features/timing-rules/timing-status";
import styles from "./receipt-day-preview.module.css";

/** The draft anchors a local-only stack, including backdated and edited drafts. */
export function ReceiptHistory({
  draft,
  saved,
  day,
  data,
  children,
}: {
  draft: Intake;
  saved: readonly Intake[];
  day: string;
  data: AppData;
  children: ReactNode;
}) {
  const group = {
    id: `review-${day}-${draft.medicationId}`,
    entries: [draft, ...saved],
  };
  return (
    <TimelineTimingRules data={data}>
      <div className={`intake-timeline ${styles.history}`} data-receipt-history>
        <IntakeCardGroup
          key={group.id}
          group={group}
          receiptHead={children}
          medications={data.medications}
          day={day}
          timeZone={data.settings.timezone}
        />
      </div>
    </TimelineTimingRules>
  );
}

/** Keep the arithmetic medication-specific even when the stack shows a shared timing rule. */
export function ReceiptTotal({
  saved,
  medicationId,
  quantity,
  strength,
  mg,
  name,
  count,
  hintId,
  shared,
}: {
  saved: readonly Intake[];
  medicationId: string;
  quantity: number;
  strength: number;
  mg: number;
  name: string;
  count: number;
  hintId: string;
  shared: boolean;
}) {
  const amounts = useMemo(() => {
    const byStrength = new Map<number, number>();
    for (const entry of saved) {
      if (entry.medicationId === medicationId) {
        byStrength.set(
          entry.strengthMg,
          (byStrength.get(entry.strengthMg) ?? 0) + entry.quantity,
        );
      }
    }
    byStrength.set(strength, (byStrength.get(strength) ?? 0) + quantity);
    return [...byStrength];
  }, [saved, medicationId, strength, quantity]);
  return (
    <div className={styles.total} data-receipt-total>
      <p>
        Updated{" "}
        <b>
          {count} {count === 1 ? "intake" : "intakes"}
        </b>{" "}
        ·{" "}
        {amounts.map(([dose, units], index) => (
          <span key={dose}>
            {index > 0 && " + "}
            <b>
              {formatDose(units)} {units === 1 ? "unit" : "units"}
            </b>{" "}
            <X aria-label="times" /> <b>{formatDose(dose)}mg</b>
          </span>
        ))}{" "}
        = <b>{formatDose(mg)}mg</b> for the day
      </p>
      <p id={hintId}>
        {shared
          ? `The stack includes medications sharing this timing rule. The total counts only ${name}.`
          : `This total counts ${name} on the tracking day you selected. Each saved dose uses its recorded strength.`}
      </p>
    </div>
  );
}

function Reading({ count, mg }: { count: number; mg: number }) {
  return (
    <>
      <span>
        <b>
          {count} {count === 1 ? "Intake" : "Intakes"}
        </b>
      </span>{" "}
      <span>
        - <b>{formatDose(mg)}mg</b> total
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
