"use client";

import { FilePenLine } from "lucide-react";
import { MedicationCard } from "@/features/medications/cards/medication-card";
import { MedicationCardDose } from "@/features/medications/cards/medication-card-dose";
import { IntakeBorderTabs } from "./intake-border-tabs";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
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
    <MedicationCard
      data-intake-card=""
      data-intake-reminder
      medication={medication}
      name={medication.name}
      formPresentation="icon"
      quantity={quantity}
      showArtworkQuantity={false}
      leading={
        <time
          className="intake-card-time"
          data-intake-time
          aria-label={"Reminder at " + medication.reminderTime}
        >
          {medication.reminderTime}
        </time>
      }
      trailing={
        <MedicationCardDose
          form={medication.form}
          quantity={quantity}
          strengthMg={medication.strengthMg}
        />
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
      decoration={<IntakeBorderTabs quantity={quantity} />}
      aria-label={`${medication.name}, reminder after ${medication.reminderTime}. ${hasEdits ? "Start a fresh draft" : "Open intake draft"} with ${amount} mg`}
      onClick={() => {
        if (hasEdits) store.clearDraft(key);
        open();
      }}
    />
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
