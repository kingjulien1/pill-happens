import { Popover } from "@base-ui/react/popover";
import { Info, History } from "lucide-react";
import type { ReactNode } from "react";
import {
  doseMg,
  formatDay,
  formatDose,
  toLocalInput,
  type Intake,
} from "@/lib/domain";
import { formatIntakeGap } from "../lib/intake-context";
import styles from "./intake-section-context.module.css";

export function MedicationSectionDescription({
  previous,
  takenAt,
  timeZone,
}: {
  previous?: Intake;
  takenAt: string;
  timeZone: string;
}) {
  if (!previous) {
    return (
      <>
        Choose how you took it, then enter the quantity in the units shown. The
        dose in milligrams updates as you type.
      </>
    );
  }
  const local = toLocalInput(previous.takenAt, timeZone);
  const date = formatDay(local.slice(0, 10), {
    weekday: undefined,
    month: "short",
    year:
      local.slice(0, 4) === toLocalInput(takenAt, timeZone).slice(0, 4)
        ? undefined
        : "numeric",
  });
  return (
    <>
      Your previous log for this medication was{" "}
      <time dateTime={previous.takenAt}>
        {date} at {local.slice(11, 16)}
      </time>
      . Enter the quantity you took this time to see the dose in milligrams.
    </>
  );
}

/** Compact, read-only checks beside the controls they help explain. */
export function IntakeSectionContext({
  kind,
  previous,
  takenAt,
  medicationName,
  info,
  hasMedication,
}: {
  kind: "medication" | "timing";
  previous?: Intake;
  takenAt: string;
  medicationName?: string;
  info?: ReactNode;
  hasMedication: boolean;
}) {
  if (kind === "timing") {
    const elapsed =
      previous && takenAt
        ? formatIntakeGap(previous.takenAt, takenAt)
        : undefined;
    const label = medicationName
      ? `Since Prior ${medicationName} Log`
      : "Since Prior Log";
    const fallback = !hasMedication
      ? "Select a medication"
      : !takenAt
        ? "Set a valid time"
        : "No prior log";
    return (
      <span className={styles.context} data-intake-section-context="timing">
        <span className={styles.value}>
          <strong>{elapsed ?? fallback}</strong>
        </span>
        {elapsed && (
          <>
            <span className={styles.divider} aria-hidden="true" />
            <span className={styles.medicationLabel}>{label}</span>
          </>
        )}
        <Popover.Root>
          <Popover.Trigger
            type="button"
            className={styles.infoButton}
            aria-label="Timing information"
          >
            <Info aria-hidden="true" strokeWidth={3} />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner
              side="top"
              align="end"
              sideOffset={7}
              className={styles.infoPosition}
            >
              <Popover.Popup
                className={styles.infoPopup}
                aria-label="Timing information"
              >
                {info ??
                  (elapsed
                    ? `${elapsed} since the last ${medicationName ?? "medication"} log at the selected time.`
                    : fallback + ".")}
                <Popover.Arrow className={styles.infoArrow} />
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </span>
    );
  }
  let label: ReactNode;
  let value: ReactNode;
  if (!hasMedication) label = "No selection";
  else if (!takenAt) label = "Time needed";
  else if (!previous) label = "No earlier logs";
  else {
    label = "Prior log";
    const dose = doseMg(previous);
    value = Number.isFinite(dose) ? (
      <strong>{formatDose(dose)} mg</strong>
    ) : (
      "Amount not set"
    );
  }
  const caption = (
    <span className={styles.label}>
      <History strokeWidth={2.25} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
  const reading = <span className={styles.value}>{value}</span>;
  return (
    <span className={styles.context} data-intake-section-context={kind}>
      {caption}
      {value != null && (
        <>
          <span className={styles.divider} aria-hidden="true" />
          {reading}
        </>
      )}
    </span>
  );
}
