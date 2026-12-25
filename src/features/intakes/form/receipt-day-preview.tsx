import { useLayoutEffect, useRef, useMemo, type ReactNode } from "react";
import { ArrowRight, X } from "lucide-react";
import { formatDose, type Medication, type Intake } from "@/lib/domain";
import { IntakeCardGroup } from "../timeline/intake-card-group";
import { INTAKE_GROUP_SPACING_PX } from "../lib/intake-stack-layout";

import { ReceiptToday } from "./receipt-day-overlay";
import styles from "./receipt-day-preview.module.css";

/** Shorten the count label only after the title suffix has yielded its space. */
export function ReceiptHeading({
  id,
  name,
  group = false,
  count,
  mg,
}: {
  id: string;
  name?: string;
  group?: boolean;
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
  }, [name, count, mg, group]);
  const prior = count === 1 ? "prior Intake" : "prior Intakes";
  const amount = group ? "" : ` at ${formatDose(mg)} mg`;
  return (
    <div ref={row} className={styles.heading}>
      <h3 id={id} title={[name, "Intake Review"].filter(Boolean).join(" ")}>
        {name && <span ref={subject}>{name}</span>}
        <span>Intake Review</span>
      </h3>
      {count !== undefined && (
        <span
          className={styles.prior}
          aria-label={`${count} ${prior}${amount}`}
        >
          <span className={styles.measure} ref={full} aria-hidden="true">
            {count} {prior}{amount}
          </span>
          {count}{" "}
          <span className={styles.priorWordToken}>
            <span>{prior}</span>
            <span>{count === 1 ? "entry" : "entries"}</span>
          </span>{" "}
          {amount}
        </span>
      )}
    </div>
  );
}

/** The draft anchors a local-only stack, including backdated and edited drafts. */
export function ReceiptHistory({
  confirmed,
  draft,
  saved,
  day,
  medications,
  timeZone,
  today,
  children,
}: {
  confirmed: boolean;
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
            uniformWidth={confirmed}
            expandedHeadGap={confirmed ? 2 * INTAKE_GROUP_SPACING_PX : 18}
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
  count,
  hintId,
  editing,
  confirmed,
}: {
  saved: readonly Intake[];
  medicationId: string;
  quantity: number;
  strength: number;
  mg: number;
  count: number;
  hintId?: string;
  confirmed?: boolean;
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
      {!confirmed && <p id={hintId}>
        {editing
          ? "Saving replaces the original entry. The total includes your edit once."
          : "The total includes this draft. Earlier doses keep their recorded strengths."}
      </p>}
    </div>
  );
}

function Reading({ count, mg, confirmed }: { count: number; mg: number; confirmed: boolean }) {
  return (
    <>
      <span>
        <b>
          {count} {count === 1 ? "Intake" : "Intakes"}
        </b>
      </span>{" "}
      <span>
        - <b>{formatDose(mg)}mg</b>{!confirmed && " total"}
      </span>
    </>
  );
}

export function ReceiptComparison({
  confirmed = false,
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
  confirmed?: boolean;
}) {
  return (
    <div className={styles.comparison} data-editing={editing || undefined}>
      {!editing && (
        <>
          <div>
            <span className="sr-only">Currently saved: </span>
            <Reading confirmed={confirmed} count={priorCount} mg={priorMg} />
          </div>
          <ArrowRight aria-hidden="true" strokeWidth={3.86} />
        </>
      )}
      <div>
        <span className="sr-only">{confirmed ? "Saved: " : "After saving: "}</span>
        <Reading confirmed={confirmed} count={projectedCount} mg={projectedMg} />
      </div>
    </div>
  );
}
