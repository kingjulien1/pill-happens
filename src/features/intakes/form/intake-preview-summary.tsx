"use client";

import { useId, type ReactNode } from "react";
import { MoveRight, Stamp } from "lucide-react";
import { formatDay, formatDose, type Medication } from "@/lib/domain";
import { InlineMedicationMark } from "@/features/medications/cards/medication-card-icon";
import styles from "./intake-form.module.css";
import change from "./intake-preview-change.module.css";

const ordinalSuffix = (count: number) => {
  const lastTwo = count % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return "th";
  return (
    ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[count % 10] ??
    "th"
  );
};

export function IntakeReceiptStamp() {
  return (
    <Stamp
      aria-hidden="true"
      className={styles.receiptStamp}
      size="1em"
      strokeWidth={2.1}
    />
  );
}

function DraftTotal({ mg }: { mg: number }) {
  return (
    <strong className={styles.draftTotal}>
      {formatDose(mg)}
      <span className={styles.amountSuffix}>{"\u00a0"}mg</span>
    </strong>
  );
}

function ChangeReading({
  value,
  dosage,
  projected = false,
}: {
  value: number;
  dosage: boolean;
  projected?: boolean;
}) {
  return (
    <span className={projected ? change.projected : change.prior}>
      <span className={change.amount}>{formatDose(value)}</span>{" "}
      <span>{dosage ? "mg" : value === 1 ? "Intake" : "Intakes"}</span>
    </span>
  );
}

export function IntakePreviewChangeRow({
  saved = false,
  priorCount,
  projectedCount,
  priorMg,
  projectedMg,
}: {
  saved?: boolean;
  priorCount: number;
  projectedCount: number;
  priorMg: number;
  projectedMg: number;
}) {
  const gradientId = useId();
  const readings = [
    {
      label: "Intakes",
      before: priorCount,
      after: projectedCount,
      dosage: false,
    },
    { label: "Dose total", before: priorMg, after: projectedMg, dosage: true },
  ];
  return (
    <dl
      className={saved ? change.row : `${change.row} ${change.draftRow}`}
      aria-label={
        saved
          ? "Tracking-day totals without and with this saved intake"
          : "Tracking-day totals if you save this intake"
      }
    >
      {readings.map(({ label, before, after, dosage }) => (
        <div key={label} className={change.metric}>
          <dt className="sr-only">{label}</dt>
          <dd>
            <span className="sr-only">From </span>
            <ChangeReading value={before} dosage={dosage} />
            <MoveRight className={change.transfer} aria-hidden="true" stroke={saved ? "currentColor" : `url(#${gradientId})`}>
              {!saved && !dosage && (
                <defs>
                  <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="3" x2="21" y1="12" y2="12">
                    <stop stopColor="var(--arrow-start)" />
                    <stop offset="1" stopColor="var(--arrow-end)" />
                  </linearGradient>
                </defs>
              )}
            </MoveRight>
            <span className="sr-only"> to </span>
            <ChangeReading value={after} dosage={dosage} projected />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The draft's projected log number and resulting tracking-day total. */
export function IntakePreviewSummary({
  saved = false,
  medicationName,
  newIntake,
  count,
  totalMg,
  trackingDay,
  isToday,
}: {
  saved?: boolean;
  medicationName: string;
  newIntake?: { medication: Medication; savedTotalMg: number };
  count: number | null;
  totalMg: number | null;
  trackingDay: string;
  isToday: boolean;
}) {
  const name = newIntake ? (
    <strong className={styles.draftMedicationName}>
      <InlineMedicationMark
        color={newIntake.medication.color}
        icon={newIntake.medication.icon}
        iconRotation={newIntake.medication.iconRotation}
      />
      {"\u2060"}
      {medicationName}
    </strong>
  ) : (
    <span className={styles.previewMedicationName}>{medicationName}</span>
  );
  const day = (
    <time dateTime={trackingDay}>
      {isToday
        ? "today"
        : `on ${formatDay(trackingDay, { weekday: "short", month: "short" })}`}
    </time>
  );
  let heading = <>Enter an amount to preview the daily total for {name}.</>;
  let detail: ReactNode = null;
  if (count !== null && totalMg !== null) {
    const ordinal = (
      <strong data-preview-log-number>
        {formatDose(count)}
        <span className={newIntake ? styles.amountSuffix : undefined}>
          {ordinalSuffix(count)}
        </span>
      </strong>
    );
    if (saved) {
      heading = (
        <>
          With this entry, you logged <strong>{count}</strong>{" "}
          {count === 1 ? "intake" : "intakes"} of {name} {day}, totaling{" "}
          <DraftTotal mg={totalMg} />.
        </>
      );
    } else if (newIntake) {
      heading = (
        <>
          This would be the {ordinal} logged intake for {name} {day}.
        </>
      );
      detail = (
        <>
          That brings the total from <DraftTotal mg={newIntake.savedTotalMg} />{" "}
          as of currently, to <DraftTotal mg={totalMg} /> should you log this
          Intake.
        </>
      );
    } else {
      heading = (
        <>
          This {ordinal} intake for {name} logs a total intake of{" "}
          <span className={styles.previewSummaryDose}>
            <strong>{formatDose(totalMg)}</strong> mg
          </span>{" "}
          {day}.
        </>
      );
    }
  }
  return (
    <header className={styles.previewSummary} data-intake-preview-summary>
      <div className={styles.summaryText}>
        <h3 className={styles.previewSummaryHeading}>{heading}</h3>
        {detail && <p className={styles.summaryDetail}>{detail}</p>}
      </div>
    </header>
  );
}
