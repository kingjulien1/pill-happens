import { ChevronDown, FileClock, NotebookPen } from "lucide-react";
import { formatDay } from "@/lib/domain";
import {
  recordedStageMinutes,
  type MorningSleepDraft,
} from "@/lib/morning-sleep";
import { reportLabels } from "@/lib/sleep-cycle-report";
import { SecondaryIntakeButton } from "./secondary-intake-button";
import { sleepRatings } from "./sleep-reading-sections";
import styles from "./sleep-cycle-import.module.css";

type Reading = { label: string; value: string };

function Readings({ items }: { items: Reading[] }) {
  return (
    <dl className={styles.readings}>
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SleepReportDraftCard({
  values,
  day,
  durable,
  disabled,
  onResume,
}: {
  values: MorningSleepDraft;
  day: string;
  durable: boolean;
  disabled: boolean;
  onResume: () => void;
}) {
  const highlights: Reading[] = [];
  const details: Reading[] = [];
  const total = recordedStageMinutes(values);
  if (total !== null && Number.isFinite(total)) {
    highlights.push({
      label: "Recorded sleep",
      value:
        total < 60
          ? `${total} min`
          : `${Math.floor(total / 60)}h ${total % 60}m`,
    });
  }
  if (values.reportScore?.trim()) {
    highlights.push({ label: "Sleep score", value: `${values.reportScore}%` });
  }
  if (values.lightsOut || values.gotUp) {
    const both = values.lightsOut && values.gotUp;
    highlights.push({
      label: both ? "Bed → wake" : values.lightsOut ? "Went to bed" : "Woke up",
      value: [values.lightsOut, values.gotUp].filter(Boolean).join(" → "),
    });
  }
  for (const key of [
    "lightMinutes",
    "dreamMinutes",
    "deepMinutes",
    "fallAsleepMinutes",
    "awakeMinutes",
    "regularity",
    "snoringMinutes",
    "coughingRate",
  ] as const) {
    const raw = values[key]?.trim();
    if (raw) {
      const unit =
        key === "regularity" ? "%" : key === "coughingRate" ? " /h" : " min";
      details.push({ label: reportLabels[key], value: raw + unit });
    }
  }
  for (const rating of sleepRatings) {
    const value = values[rating.key];
    if (value !== null)
      details.push({ label: rating.label, value: `${value}/10` });
  }
  // Promote available readings when a partial report has no score or times.
  highlights.push(...details.splice(0, 3 - highlights.length));

  return (
    <section className={styles.savedReport} aria-label="Report draft">
      <header className={styles.draftHeading}>
        <FileClock size={22} strokeWidth={1.8} aria-hidden="true" />
        <div>
          <h4>Report draft</h4>
          <time dateTime={day}>
            {formatDay(day, { weekday: "short", month: "short" })}
          </time>
        </div>
        <span className={styles.storage}>
          {durable ? "On this device" : "This visit only"}
        </span>
      </header>
      {highlights.length > 0 && <Readings items={highlights} />}
      {details.length > 0 && (
        <details className={styles.moreReadings}>
          <summary>
            {details.length} more{" "}
            {details.length === 1 ? "reading" : "readings"}
            <ChevronDown size={14} aria-hidden="true" />
          </summary>
          <Readings items={details} />
        </details>
      )}
      <SecondaryIntakeButton
        className={styles.resumeButton}
        icon={<NotebookPen />}
        face="#c9e6ff"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={onResume}
      >
        Resume review
      </SecondaryIntakeButton>
      <p>
        Apply the readings to this morning’s check-in when you’re ready.
        Importing another report replaces this draft.
      </p>
    </section>
  );
}
