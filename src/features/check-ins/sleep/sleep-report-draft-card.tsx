import { FileClock } from "lucide-react";
import { recordedStageMinutes, type MorningSleepDraft } from "./lib/morning-sleep";
import { EmeraldCheckInAction } from "../check-in-action";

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
    <EmeraldCheckInAction
      icon={FileClock}
      title="Sleep report draft"
      detail={`${summary || "Resume review"}${durable ? "" : " · This visit only"}`}
      disabled={disabled}
      onClick={onResume}
      aria-haspopup="dialog"
    />
  );
}
