"use client";

import { useMemo } from "react";
import { AlarmClock, ChevronRight, FilePenLine } from "lucide-react";
import { MedicationCardBase } from "./medication-card-base";
import { useJournalWorkspace, useWorkspaceSnapshot } from "./journal-drafts";
import {
  medicationReminderSchedule,
  pendingIntakeReminders,
  reminderDraftKey,
} from "@/lib/intake-reminders";
import {
  doseMg,
  formatDose,
  type AppData,
  type Medication,
} from "@/lib/domain";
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
    <div>
      <MedicationCardBase
        className={styles.reminder}
        color={medication.color}
        icon={medication.icon}
        iconRotation={medication.iconRotation}
        quantity={quantity}
        aria-label={`${medication.name}, reminder after ${medication.reminderTime}. ${hasEdits ? "Start a fresh draft" : "Open intake draft"} with ${amount} mg`}
        onClick={() => {
          if (hasEdits) store.clearDraft(key);
          open();
        }}
      >
        <div className={styles.copy}>
          <strong title={medication.name}>{medication.name}</strong>
          <span className={styles.clock}>
            <AlarmClock aria-hidden="true" />
            <time>{medication.reminderTime}</time>
          </span>
          <span className={styles.status}>
            {hasEdits ? "Start a fresh draft" : "No intake logged"}
          </span>
          <span className={styles.action}>
            <b>{amount}</b> mg <ChevronRight aria-hidden="true" />
          </span>
        </div>
      </MedicationCardBase>
      {hasEdits && (
        <button type="button" className={styles.resume} onClick={open}>
          <FilePenLine size={13} />
          Resume edited draft
        </button>
      )}
    </div>
  );
}

export function IntakeReminders({
  data,
  day,
  now,
}: {
  data: AppData;
  day: string;
  now: Date;
}) {
  const schedule = useMemo(
    () =>
      medicationReminderSchedule(data.medications, day, data.settings.timezone),
    [data.medications, day, data.settings.timezone],
  );
  const reminders = pendingIntakeReminders(data, day, now, schedule);
  if (!reminders.length) return null;
  return (
    <section aria-label="Intake reminders" className={styles.list}>
      {reminders.map(({ medication }) => (
        <ReminderCard key={medication.id} medication={medication} day={day} />
      ))}
    </section>
  );
}
