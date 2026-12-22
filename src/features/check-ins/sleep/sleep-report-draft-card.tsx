import { ArrowUpRight, FileClock } from "lucide-react";
import { recordedStageMinutes, type MorningSleepDraft } from "./lib/morning-sleep";
import styles from "./sleep-report-draft-card.module.css";

/** One tap resumes the review. Only show metrics that the report actually contains. */
export function SleepReportDraftCard({ values, durable, disabled, onResume }: {
  values: MorningSleepDraft;
  durable: boolean;
  disabled: boolean;
  onResume: () => void;
}) {
  const total = values.importOrigins && values.sleepHours !== ""
    ? Number(values.sleepHours) * 60 + Number(values.sleepMinutes)
    : recordedStageMinutes(values);
  const duration = total == null ? null : total < 60 ? `${total}m` : `${Math.floor(total / 60)}h ${total % 60}m`;
  const summary = [
    values.reportScore?.trim() && `Score ${values.reportScore}%`,
    duration && `${duration} asleep`,
  ].filter(Boolean).join(" · ");

  return (
    <button type="button" className={styles.card} disabled={disabled} onClick={onResume} aria-haspopup="dialog">
      <span className={styles.icon}><FileClock size={23} aria-hidden="true" /></span>
      <span className={styles.copy}>
        <strong>Sleep report draft</strong>
        <span>{summary || "Resume review"}{!durable && " · This visit only"}</span>
      </span>
      <ArrowUpRight size={17} aria-hidden="true" />
    </button>
  );
}
