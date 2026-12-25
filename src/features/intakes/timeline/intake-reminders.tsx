"use client";

import { AlarmClock, ChevronRight, FilePenLine } from "lucide-react";
import { MedicationCardBase } from "@/features/medications/cards/medication-card-base";
import { MedicationQuantityBadge } from "@/features/medications/cards/medication-card-icon";
import { useJournalWorkspace, useWorkspaceSnapshot } from "@/providers/journal-drafts";
import {
  type pendingIntakeReminders,
  reminderDraftKey,
} from "../lib/intake-reminders";
import { doseMg, formatDose, type Medication } from "@/lib/domain";
import styles from "./intake-reminders.module.css";

function ReminderCard({
  medication,
  day,
}: {
  medication: Medication;
  day: string;
}) {
  const { store, openDialog } = useJournalWorkspace();
  const key = reminderDraftKey(medication.id, day);
  const hasEdits = useWorkspaceSnapshot(store, (snapshot) =>
    Boolean(snapshot.drafts[key]),
  );
  const open = () => openDialog({ kind: "intake-new", id: medication.id, day });
  const quantity = medication.defaultQuantity ?? 1;
  const amount = formatDose(
    doseMg({ quantity, strengthMg: medication.strengthMg }),
  );
  return (
    <MedicationCardBase
      data-intake-card=""
      data-intake-reminder
      className={styles.reminder}
      color={medication.color}
      icon={medication.icon}
      iconRotation={medication.iconRotation}
      quantity={quantity}
      artworkBadge={
        <MedicationQuantityBadge quantity={quantity} hasIndicators={false} />
      }
      artworkControls={
        hasEdits ? (
          <button
            type="button"
            className={styles.resume}
            onClick={open}
            aria-label={`Resume edited draft for ${medication.name}`}
            title="Resume edited draft"
          >
            <span>
              <FilePenLine size={12} aria-hidden="true" />
              Resume
            </span>
          </button>
        ) : undefined
      }
      decoration={
        <svg className={styles.dashedRim} aria-hidden="true" focusable="false">
          <rect width="100%" height="100%" />
        </svg>
      }
      aria-label={`${medication.name}, reminder after ${medication.reminderTime}. ${hasEdits ? "Start a fresh draft" : "Open intake draft"} with ${amount} mg`}
      onClick={() => {
        if (hasEdits) store.clearDraft(key);
        open();
      }}
    >
      <div className="medication-card-details intake-card-details">
        <div
          className="medication-card-heading intake-card-heading"
          data-has-leading="false"
        >
          <strong className="intake-card-name" title={medication.name}>
            {medication.name}
          </strong>
          <span className={styles.clock}>
            <AlarmClock aria-hidden="true" />
            <time>{medication.reminderTime}</time>
          </span>
        </div>
        <div className="medication-card-bottom intake-card-bottom">
          <span className={styles.status}>
            {hasEdits ? "Start a fresh draft" : "No intake logged"}
          </span>
          <span className={styles.action}>
            <b>{amount}</b> mg <ChevronRight aria-hidden="true" />
          </span>
        </div>
      </div>
    </MedicationCardBase>
  );
}

export function IntakeReminders({
  day,
  reminders,
}: {
  day: string;
  reminders: ReturnType<typeof pendingIntakeReminders>;
}) {
  if (!reminders.length) return null;
  return (
    <section aria-label="Intake reminders" className="intake-timeline">
      {reminders.map(({ medication }) => (
        <ReminderCard key={medication.id} medication={medication} day={day} />
      ))}
    </section>
  );
}
