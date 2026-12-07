import { useId } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  FileClock,
  Sparkles,
} from "lucide-react";
import { formatDay } from "@/lib/domain";
import {
  recordedStageMinutes,
  type MorningSleepDraft,
} from "./lib/morning-sleep";
import { reportLabels } from "./lib/sleep-cycle-report";
import { sleepRatings } from "./sleep-reading-sections";
import styles from "./sleep-report-draft-card.module.css";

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
  const headingId = useId();
  const highlights: Reading[] = [];
  const details: Reading[] = [];
  const total = recordedStageMinutes(values);
  if (total !== null && Number.isFinite(total)) {
    highlights.push({
      label: "Recorded stages",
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
    <section className={styles.savedReport} aria-labelledby={headingId}>
      <div className={styles.eyebrow}>
        <span>
          <Sparkles size={14} aria-hidden="true" /> Your review
        </span>
        <span className={styles.eyebrowLine} aria-hidden="true" />
        <span>Pick up where you left off</span>
      </div>
      <div className={styles.card}>
        <header className={styles.header}>
          <span className={styles.icon}>
            <FileClock size={23} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className={styles.title}>
            <h4 id={headingId}>Sleep report draft</h4>
            <time dateTime={day}>
              {formatDay(day, { weekday: "short", month: "short" })}
            </time>
          </div>
        </header>
        <div className={styles.status} data-durable={durable}>
          <span className={styles.statusIcon} aria-hidden="true">
            {durable ? <Check size={12} /> : "!"}
          </span>
          <span>
            {durable ? "Saved on this device" : "Available for this visit only"}
          </span>
        </div>
        {highlights.length > 0 ? (
          <Readings items={highlights} />
        ) : (
          <p className={styles.empty}>
            Your review is ready to continue. Add any readings you know.
          </p>
        )}
        {details.length > 0 && (
          <details className={styles.moreReadings}>
            <summary>
              <span>
                {details.length} more{" "}
                {details.length === 1 ? "reading" : "readings"}
              </span>
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <Readings items={details} />
          </details>
        )}
        <button
          type="button"
          className={styles.resumeButton}
          aria-haspopup="dialog"
          disabled={disabled}
          onClick={onResume}
        >
          <span>Resume review</span>
          <ArrowUpRight size={19} aria-hidden="true" />
        </button>
        <p className={styles.footnote}>
          Not applied to your check-in yet. Importing another report replaces
          this review draft.
        </p>
      </div>
    </section>
  );
}
