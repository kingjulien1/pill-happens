"use client";

import {
  goalLimit,
  goalUnit,
  unitLabel,
} from "@/features/goals/lib/goal-target";
import { getMedicationCategory } from "@/features/medications/lib/medication-categories";
import { useMemo, type ReactNode } from "react";
import {
  BedDouble,
  ArrowRight,
  BookOpen,
  Brain,
  Footprints,
  CalendarDays,
  Clock3,
  Moon,
  Target,
  Waves,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { MedicationCardIcon } from "@/features/medications/cards/medication-card-icon";
import { DailyMoodIndicators } from "@/features/check-ins/daily-mood-icon";
import { DAILY_MOOD_VALUES } from "@/features/check-ins/lib/daily-check-in";
import { EVENING_EFFORT_RATINGS } from "@/features/check-ins/lib/check-in-rating";
import { formatDay, formatDose } from "@/lib/domain";
import type {
  NotificationChangePreview as ChangePreview,
  NotificationPreviewRecord,
} from "./lib/notification-change-preview";
import { recordNotificationContent } from "./lib/record-notification-content";
import { MorningReceipt } from "./morning-receipt";
import { MedicationPreview } from "./notification-medication-preview";
import { NotificationIntakeReceipt } from "./notification-intake-receipt";
export { MedicationPreview } from "./notification-medication-preview";
import styles from "./notification-change-preview.module.css";

/** Actual card presentation, backed only by confirmed immutable display data. */
export function NotificationChangePreview({
  preview,
  groupReview = false,
}: {
  preview: ChangePreview;
  groupReview?: boolean;
}) {
  if (!preview.before && !preview.after) return null;
  if (
    preview.after?.kind === "intake" &&
    (!preview.before || preview.before.kind === "intake")
  )
    return (
      <NotificationIntakeReceipt
        groupReview={groupReview}
        before={preview.before}
        after={preview.after}
        medicationChanged={preview.medicationChanged}
      />
    );
  return <RecordReceiptPreview preview={preview} />;
}

function RecordReceiptPreview({ preview }: { preview: ChangePreview }) {
  const content = useMemo(() => recordNotificationContent(preview), [preview]);
  const record = preview.after ?? preview.before;
  if (!record) return null;
  return (
    <div
      className={styles.root}
      data-notification-change-preview
      data-record-receipt={record.kind}
    >
      <section
        aria-label={preview.after ? "Saved record" : "Removed record"}
        data-notification-snapshot={preview.after ? "after" : "before"}
      >
        <RecordPreview record={record} />
      </section>
      {!!content?.changes.length && (
        <dl className="notice-changes" aria-label="Changed values" tabIndex={0}>
          {content.changes.map((change) => (
            <div key={change.label}>
              <dt>{change.label}</dt>
              <dd>
                {change.before} <ArrowRight aria-label="changed to" />{" "}
                <b>{change.after}</b>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <span className={styles.metric} role="img" title={label} aria-label={label}>
      <Icon aria-hidden="true" />
      <span aria-hidden="true">{children}</span>
    </span>
  );
}

function Panel({
  kind,
  artwork,
  children,
}: {
  kind: "check-in" | "goal" | "timezone";
  artwork: ReactNode;
  children: ReactNode;
}) {
  return (
    <article className={styles.panel} data-notification-record={kind}>
      {artwork}
      <div className={styles.copy}>{children}</div>
    </article>
  );
}

function RecordPreview({ record }: { record: NotificationPreviewRecord }) {
  if (record.kind === "intake" || record.kind === "medication")
    return <MedicationPreview record={record} />;
  if (record.kind === "check-in") {
    if (record.period === "morning") return <MorningReceipt record={record} />;
    const moods = DAILY_MOOD_VALUES.filter((mood) =>
      record.moods.includes(mood),
    );
    const Icon = Moon;
    return (
      <Panel
        kind="check-in"
        artwork={
          <span className={styles.symbol} aria-hidden="true">
            <Icon />
          </span>
        }
      >
        <div className={styles.heading}>
          <strong className={styles.name}>
            Evening Check-In
          </strong>
          <DailyMoodIndicators moods={moods} className={styles.moods} />
        </div>
        <div className={styles.metrics}>
          <Metric icon={BookOpen} label={record.words + " words"}>
            {record.words} words
          </Metric>
          {record.energy !== null && (
            <Metric
              icon={Zap}
              label={
                "Energy " + record.energy + " out of " + record.energyScale
              }
            >
              {record.energy}/{record.energyScale}
            </Metric>
          )}
          {record.stress !== null && (
            <Metric
              icon={Waves}
              label={
                "Stress " + record.stress + " out of " + record.stressScale
              }
            >
              {record.stress}/{record.stressScale}
            </Metric>
          )}
          {EVENING_EFFORT_RATINGS.map(({ key, label }) =>
            record[key] == null ? null : (
              <Metric
                key={key}
                icon={key === "mentalEffort" ? Brain : Footprints}
                label={`${label} ${record[key]} out of 10`}
              >
                {record[key]}/10
              </Metric>
            ),
          )}
          {record.sleepHours !== null && (
            <Metric
              icon={BedDouble}
              label={formatDose(record.sleepHours) + " hours of sleep"}
            >
              {formatDose(record.sleepHours)}h
            </Metric>
          )}
          {record.bedtime && (
            <Metric icon={Moon} label={"Bedtime " + record.bedtime}>
              {record.bedtime}
            </Metric>
          )}
        </div>
      </Panel>
    );
  }
  if (record.kind === "goal")
    return (
      <Panel
        kind="goal"
        artwork={
          record.medication ? (
            <MedicationCardIcon
              color={record.medication.color}
              icon={record.medication.icon}
              iconRotation={record.medication.iconRotation}
              className={styles.goalIcon}
            />
          ) : (
            <span className={styles.symbol} aria-hidden="true">
              <Target />
            </span>
          )
        }
      >
        <div className={styles.heading}>
          <strong className={styles.name}>
            {record.category
              ? getMedicationCategory(record.category).label
              : (record.medication?.name ?? "Medication Goal")}
          </strong>
          <strong className={styles.goalAmount}>
            {formatDose(goalLimit(record))}
            <small>{unitLabel(goalUnit(record), goalLimit(record))}/day</small>
          </strong>
        </div>
        <div className={styles.range}>
          <CalendarDays aria-hidden="true" />
          <time dateTime={record.startsOn}>
            {formatDay(record.startsOn, {
              month: "short",
              day: "numeric",
            })}
          </time>
          <span aria-hidden="true">→</span>
          {record.endsOn ? (
            <time dateTime={record.endsOn}>
              {formatDay(record.endsOn, {
                month: "short",
                day: "numeric",
              })}
            </time>
          ) : (
            <span>Open-ended</span>
          )}
        </div>
      </Panel>
    );
  return (
    <Panel
      kind="timezone"
      artwork={
        <span className={styles.symbol} aria-hidden="true">
          <Clock3 />
        </span>
      }
    >
      <span className={styles.detailLabel}>Journal Timezone</span>
      <strong className={styles.timezone}>{record.timeZone}</strong>
    </Panel>
  );
}
