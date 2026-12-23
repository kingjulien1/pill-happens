"use client";

import { useId, useState, type ReactNode } from "react";
import { AudioLines, BookOpen, ChevronDown, Gauge } from "lucide-react";
import {
  getMorningSleepSummary,
  recordedStageMinutes,
  recordedSleepOnset,
  nightFeelingPercent,
  sleepTargetMinutes,
  type MorningSleepDraft,
} from "./lib/morning-sleep";
import { CircularStatistic } from "@/components/statistics/circular-statistic";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { StatisticBar } from "@/components/statistics/statistic-bar";
import styles from "./sleep-score-summary.module.css";

function duration(minutes: number | null | undefined) {
  if (minutes == null) return "—";
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

function reportNumber(
  raw: string | undefined,
  maximum: number,
  decimal = false,
) {
  const text = raw?.trim();
  if (!text || !(decimal ? /^\d+(?:\.\d+)?$/ : /^\d+$/).test(text)) return null;
  const number = Number(text);
  return Number.isFinite(number) && number <= maximum ? number : null;
}

const stages = [
  { key: "lightMinutes", label: "Light", tone: "blue" },
  { key: "dreamMinutes", label: "Dream", tone: "violet" },
  { key: "deepMinutes", label: "Deep", tone: "fuchsia" },
] as const;

function SleepMetric({
  label,
  value,
  unit,
  detail,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  detail: ReactNode;
}) {
  return (
    <div data-sleep-metric={label.toLowerCase().replaceAll(" ", "-")}>
      <dt>{label}</dt>
      <dd className={styles.metricValue}>
        {value ?? "—"}
        {value != null && unit && <span>{unit}</span>}
      </dd>
      <dd className={styles.metricNote}>{detail}</dd>
    </div>
  );
}

export function SleepScoreSummary({
  value,
  disabled,
  compact = false,
}: {
  value: MorningSleepDraft;
  disabled: boolean;
  compact?: boolean;
}) {
  const id = useId();
  const stageTotal = recordedStageMinutes(value);
  const savedHours = reportNumber(value.sleepHours, 24);
  const savedMinutes = reportNumber(value.sleepMinutes, 59);
  const legacyTotal =
    savedHours === null && savedMinutes === null
      ? null
      : (savedHours ?? 0) * 60 + (savedMinutes ?? 0);
  const total =
    stageTotal === null || (value.importOrigins && legacyTotal !== null)
      ? legacyTotal
      : Number.isFinite(stageTotal)
        ? stageTotal
        : null;
  const summary = getMorningSleepSummary({
    lightsOut: value.lightsOut,
    gotUp: value.gotUp,
    outOfBed: value.outOfBed,
    totalSleepMinutes: total,
  });
  const score = reportNumber(value.reportScore, 100);
  const awake = reportNumber(value.awakeMinutes, 1440);
  const snoring = reportNumber(value.snoringMinutes, 1440);
  const coughing = reportNumber(value.coughingRate, Infinity, true);
  const latency = reportNumber(value.fallAsleepMinutes, 1440);
  const onset = recordedSleepOnset({
    lightsOut: value.lightsOut,
    fellAsleep: value.fellAsleep,
    fallAsleepMinutes: latency,
  });
  const [helpOpen, setHelpOpen] = useState(false);
  const felt = nightFeelingPercent(value);
  const timeShare =
    summary.sleepEfficiency === null
      ? null
      : Math.round(summary.sleepEfficiency);
  const sleepStages = stages.map((stage) => ({
    ...stage,
    minutes: reportNumber(value[stage.key], 1440),
  }));
  const recordedStages = sleepStages.filter((stage) => stage.minutes !== null);
  const hasStageBreakdown =
    stageTotal !== null && Number.isFinite(stageTotal) && stageTotal > 0;
  return (
    <DialogSubsection
      recap
      caption={<span className={styles.heading}>The Night, In Numbers</span>}
      detail={
        <span className={styles.heading}>
          {recordedStages.length} of 3 stages
        </span>
      }
      headingId={`${id}-heading`}
      description={
        compact
          ? "Check the score and recorded sleep stages before applying these readings."
          : "Your Sleep Cycle report supplies the score. The stages and bedtimes above show how much of the night you spent asleep."
      }
    >
      <section
        className={styles.section}
        aria-labelledby={`${id}-heading`}
        data-compact={compact || undefined}
        data-sleep-score-summary
      >
        <dl className={styles.overnightTiming} aria-label="Overnight timing">
          <div>
            <dt>Fell Asleep / Woke Up</dt>
            <dd>
              {onset ?? "—"} / {value.gotUp || "—"}
            </dd>
          </div>
          <div>
            <dt>Total asleep</dt>
            <dd>
              {total === null ? (
                <span>Not recorded</span>
              ) : total < 60 ? (
                `${total} min`
              ) : (
                duration(total)
              )}
            </dd>
          </div>
        </dl>
        <div className={styles.ringSlot}>
          <CircularStatistic
            label="Sleep Score"
            value={score}
            animate={!disabled}
            caption={
              score === null
                ? "Awaiting a report score"
                : "From your sleep report"
            }
          />
        </div>
        <div className={styles.stageSummary} data-sleep-stage-summary>
          <div className={styles.stageHeading}>
            <strong>How Your Sleep Adds Up</strong>
            <span>Recorded stages only</span>
          </div>
          <StatisticBar
            label={
              hasStageBreakdown
                ? recordedStages
                    .map((stage) => stage.label + " " + duration(stage.minutes))
                    .join(", ")
                : stageTotal === 0
                  ? "Recorded stages total zero minutes"
                  : "Add a sleep stage to see its share"
            }
            segments={(compact ? sleepStages : recordedStages).map((stage) => ({
              label: stage.label,
              value: stage.minutes,
              tone: stage.tone,
              display: duration(stage.minutes),
            }))}
          />
        </div>
        {!compact && (
          <>
            <div className={styles.overview}>
              <p className={styles.groupLabel}>Night details</p>
              <p className={styles.groupLabel}>Sleep totals</p>
              <dl className={styles.stats}>
                <SleepMetric
                  label="Sleep target gap"
                  value={
                    total === null
                      ? null
                      : duration(Math.max(0, sleepTargetMinutes - total))
                  }
                  detail="To your 10h 30m target"
                />
                <SleepMetric
                  label="Time awake"
                  value={awake === null ? null : duration(awake)}
                  detail={
                    awake === null
                      ? "Add awake time above"
                      : "From your sleep report"
                  }
                />
                <SleepMetric
                  label="Time to fall asleep"
                  value={latency}
                  unit="min"
                  detail={
                    latency === null
                      ? "Add Asleep After above"
                      : "From bedtime to sleep onset"
                  }
                />
                <SleepMetric
                  label="Time in bed"
                  value={duration(summary.timeInBedMinutes)}
                  detail={
                    summary.timeInBedMinutes !== null
                      ? `${value.lightsOut} → ${value.outOfBed || value.gotUp}`
                      : "Add bed & wake times"
                  }
                />
                <SleepMetric
                  label="How the night felt"
                  value={felt}
                  unit="%"
                  detail={
                    felt === null
                      ? "Rate your sleep above"
                      : "From your check-in ratings"
                  }
                />
                <SleepMetric
                  label="Sleep efficiency"
                  value={timeShare}
                  unit="%"
                  detail={
                    timeShare !== null
                      ? "Recorded sleep ÷ time in bed"
                      : "Add sleep duration and bed times"
                  }
                />
              </dl>
            </div>
            <div className={styles.sounds} data-sleep-metric="night-sounds">
              <strong>
                <AudioLines aria-hidden="true" size={15} />
                Night sounds
              </strong>
              <dl>
                <div>
                  <dt>Snoring</dt>
                  <dd>{snoring === null ? "—" : `${snoring} min`}</dd>
                </div>
                <div>
                  <dt>Coughing</dt>
                  <dd>{coughing === null ? "—" : `${coughing}/h`}</dd>
                </div>
              </dl>
            </div>
            <footer
              className={styles.footer}
              aria-labelledby={`${id}-footer-heading`}
              data-sleep-summary-footer
            >
              <h4 id={`${id}-footer-heading`}>How this recap works</h4>
              <div className={styles.footerLinks}>
                <a
                  href="/guide#check-in"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Check-in guide (opens in a new tab)"
                >
                  <BookOpen aria-hidden="true" />
                  Guide
                </a>
                <button
                  type="button"
                  aria-labelledby={`${id}-footer-heading`}
                  aria-expanded={helpOpen}
                  aria-controls={`${id}-help`}
                  onClick={() => setHelpOpen(!helpOpen)}
                >
                  <ChevronDown aria-hidden="true" strokeWidth={2.45} />
                </button>
                <a
                  href="https://support.sleepcycle.com/hc/en-us/articles/206704659-How-does-the-app-calculate-Sleep-Quality"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Sleep Cycle score explanation (opens in a new tab)"
                >
                  <Gauge aria-hidden="true" />
                  Score
                </a>
              </div>
              <div id={`${id}-help`} hidden={!helpOpen}>
                <p>
                  <strong>Sleep efficiency</strong> is the percentage of your
                  time in bed spent asleep. Stage bars share only the minutes
                  you have entered. A blank stage is unknown, and 0 is a
                  recorded zero.
                </p>
                <p>
                  <strong>How the night felt</strong> averages your answered
                  restfulness, sleep quality, depth and wakefulness ratings on a
                  0–100 scale. Lower sleepiness means more wakefulness. Dream
                  recall describes what you remember and stays separate.
                </p>
              </div>
            </footer>
          </>
        )}
      </section>
    </DialogSubsection>
  );
}
