import { Moon, Sunrise } from "lucide-react";
import { formatDay } from "@/lib/domain";
import { dailyMoodById } from "@/features/check-ins/lib/daily-mood-catalog";
import { intervalText } from "@/features/timing-rules/timing-rules";
import type { NotificationPreviewRecord } from "./lib/notification-change-preview";
import styles from "./morning-receipt.module.css";

const stages = [
  ["lightMinutes", "Light"],
  ["dreamMinutes", "REM"],
  ["deepMinutes", "Deep"],
] as const;
export function MorningReceipt({
  record,
}: {
  record: Extract<NotificationPreviewRecord, { kind: "check-in" }>;
}) {
  const { sleep, sleepHours } = record;
  const bands = stages.flatMap(([key, label]) =>
    sleep?.[key] == null ? [] : [{ key, label, minutes: sleep[key] }],
  );
  const total = sleepHours == null ? undefined : Math.round(sleepHours * 60);
  const readings = [
    [
      "Sleep score",
      sleep?.reportScore != null ? sleep.reportScore + "/100" : null,
    ],
    [
      "Time awake",
      sleep?.awakeMinutes != null ? intervalText(sleep.awakeMinutes) : null,
    ],
    ["Awakenings", sleep?.awakenings],
    [
      "Energy",
      record.energy != null ? record.energy + "/" + record.energyScale : null,
    ],
    [
      "Stress",
      record.stress != null ? record.stress + "/" + record.stressScale : null,
    ],
  ].filter(([, v]) => v != null);
  const moodNames = record.moods.map((m) => dailyMoodById(m)?.label ?? m);
  return (
    <article
      className={styles.card}
      data-notification-record="check-in"
      aria-label="Morning check-in summary"
    >
      <header>
        <span className={styles.sun}>
          <Sunrise aria-hidden />
        </span>
        <div>
          <h3>Morning Check-In</h3>
          <time dateTime={record.day}>
            {formatDay(record.day, {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </time>
        </div>
        {total != null && (
          <span className={styles.total}>
            <strong>{intervalText(total)}</strong>
            <small>
              {sleep?.partial ? "Partial sleep total" : "Time slept"}
            </small>
          </span>
        )}
      </header>
      {(sleep?.lightsOut || sleep?.gotUp) && (
        <div className={styles.clocks}>
          {sleep.lightsOut && (
            <span>
              <Moon aria-hidden />
              Bed <b>{sleep.lightsOut}</b>
            </span>
          )}
          {sleep.gotUp && (
            <span>
              <Sunrise aria-hidden />
              Woke <b>{sleep.gotUp}</b>
            </span>
          )}
        </div>
      )}
      {bands.length > 0 && (
        <div className={styles.stages} aria-label="Recorded sleep stages">
          <div className={styles.chart} aria-hidden>
            {bands
              .filter((b) => b.minutes > 0)
              .map((b) => (
                <i key={b.key} data-stage={b.key} style={{ flex: b.minutes }} />
              ))}
          </div>
          <div className={styles.legend}>
            {bands.map((b) => (
              <span key={b.key} data-stage={b.key}>
                {b.label} <b>{intervalText(b.minutes)}</b>
              </span>
            ))}
          </div>
        </div>
      )}
      {!!readings.length && (
        <dl className={styles.readings}>
          {readings.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {moodNames.length > 0 && (
        <p className={styles.feelings}>
          <b>Feelings</b> {moodNames.join(" · ")}
        </p>
      )}
      {record.words > 0 && (
        <p className={styles.feelings}>
          <b>Journal</b> {record.words} {record.words === 1 ? "word" : "words"}
        </p>
      )}
      {total == null &&
        !bands.length &&
        !readings.length &&
        !sleep?.lightsOut &&
        !sleep?.gotUp &&
        !moodNames.length &&
        !record.words && (
          <p className={styles.feelings}>No sleep or mood readings recorded.</p>
        )}
    </article>
  );
}
