import { useLayoutEffect, useRef, useMemo, type ReactNode } from "react";
import { IterationCcw, X } from "lucide-react";
import { formatDose, type Medication, type Intake } from "@/lib/domain";
import { IntakeCardGroup } from "../timeline/intake-card-group";

import { ReceiptToday } from "./receipt-day-overlay";
import styles from "./receipt-day-preview.module.css";

/** Shorten the count label only after the title suffix has yielded its space. */
export function ReceiptHeading({
  id,
  name,
  count,
  mg,
}: {
  id: string;
  name?: string;
  count?: number;
  mg: number;
}) {
  const row = useRef<HTMLDivElement>(null);
  const subject = useRef<HTMLSpanElement>(null);
  const full = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = row.current,
      stat = full.current,
      med = subject.current;
    if (!el || !stat || !med) return;
    const fit = () => {
      const gap = parseFloat(getComputedStyle(el).columnGap);
      el.dataset.short = String(
        med.scrollWidth + stat.offsetWidth + gap + 16 > el.clientWidth,
      );
    };
    fit();
    const observer = new ResizeObserver(fit);
    for (const node of [el, stat, med]) observer.observe(node);
    return () => observer.disconnect();
  }, [name, count, mg]);
  const prior = count === 1 ? "prior Intake" : "prior Intakes";
  return (
    <div ref={row} className={styles.heading}>
      <h3 id={id} title={[name, "Intake Review"].filter(Boolean).join(" ")}>
        {name && <span ref={subject}>{name}</span>}
        <span>Intake Review</span>
      </h3>
      {count !== undefined && (
        <span
          className={styles.prior}
          aria-label={`${count} ${prior} at ${formatDose(mg)} mg`}
        >
          <span className={styles.measure} ref={full} aria-hidden="true">
            {count} {prior} at {formatDose(mg)} mg
          </span>
          {count}{" "}
          <span className={styles.priorWordToken}>
            <span>{prior}</span>
            <span>{count === 1 ? "entry" : "entries"}</span>
          </span>{" "}
          at {formatDose(mg)} mg
        </span>
      )}
    </div>
  );
}

/** The draft anchors a local-only stack, including backdated and edited drafts. */
export function ReceiptHistory({
  draft,
  saved,
  day,
  medications,
  timeZone,
  today,
  children,
}: {
  draft: Intake;
  saved: readonly Intake[];
  day: string;
  medications: Medication[];
  timeZone: string;
  today?: string;
  children: ReactNode;
}) {
  const group = {
    id: `review-${day}-${draft.medicationId}`,
    entries: [draft, ...saved],
  };
  return (

      <ReceiptToday.Provider value={today}>
        <div
          className={`intake-timeline ${styles.history}`}
          data-receipt-history
        >
          <IntakeCardGroup
            key={group.id}
            group={group}
            receiptHead={children}
            medications={medications}
            day={day}
            timeZone={timeZone}
          />
        </div>
      </ReceiptToday.Provider>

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
  editing,
  confirmed,
}: {
  saved: readonly Intake[];
  medicationId: string;
  quantity: number;
  strength: number;
  mg: number;
  name: string;
  count: number;
  hintId?: string;
  confirmed?: boolean;
  shared: boolean;
  editing: boolean;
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
        = <b>{formatDose(mg)}mg</b>
      </p>
      <p id={hintId}>
        {shared
          ? `Shared-rule entries appear here. Only ${name} counts toward this total.`
          : confirmed
            ? "Each dose counts once, using its recorded strength."
            : editing
            ? "Saving replaces the original entry. The total includes your edit once."
            : "The total includes this draft. Earlier doses keep their recorded strengths."}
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
  editing,
  priorCount,
  priorMg,
  projectedCount,
  projectedMg,
}: {
  editing: boolean;
  priorCount: number;
  priorMg: number;
  projectedCount: number;
  projectedMg: number;
}) {
  return (
    <div className={styles.comparison} data-editing={editing || undefined}>
      {!editing && (
        <>
          <div>
            <span className="sr-only">Currently saved: </span>
            <Reading count={priorCount} mg={priorMg} />
          </div>
          <IterationCcw aria-hidden="true" strokeWidth={3.86} />
        </>
      )}
      <div>
        <span className="sr-only">After saving: </span>
        <Reading count={projectedCount} mg={projectedMg} />
      </div>
    </div>
  );
}
