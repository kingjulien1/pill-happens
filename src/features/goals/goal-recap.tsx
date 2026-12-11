"use client";

import { useId, useMemo } from "react";
import { Layers2, Pill, SlidersHorizontal } from "lucide-react";
import { dayIntakeCount, dayIntakes, dayKey, type AppData, type Intake } from "@/lib/domain";
import { goalLimit } from "./lib/goal-target";
import { type DayGoalReading } from "./lib/goal-progress";
import { getMedicationCategories } from "@/features/medications/lib/medication-categories";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import {
  DialogFooterLink,
  DialogFooterNavigation,
} from "@/components/dialogs/dialog-footer-navigation";
import { DialogSubsectionHeader } from "@/components/dialogs/dialog-subsection";
import { GoalCheckInHeader } from "./goal-check-in-header";
import { GoalRecapOverview } from "./goal-recap-overview";
import { goalRecapDrafts, noDraftContribution } from "./lib/goal-recap-drafts";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import { useJournalClock } from "@/providers/journal-provider";
import styles from "./day-goals.module.css";

import { GoalCard } from "./goal-recap-card";

const emptyEntries: Intake[] = [];

function loggedProgress(reading: DayGoalReading) {
  if (reading.amount === null) return -1;
  const limit = goalLimit(reading.goal);
  return limit > 0 ? reading.amount / limit : reading.amount > 0 ? Infinity : 1;
}

export function GoalRecap({
  data,
  day,
  rows,
  onNavigate,
  directory = false,
}: {
  data: AppData;
  day: string;
  rows: DayGoalReading[];
  onNavigate?: () => void;
  directory?: boolean;
}) {
  const entries = useMemo(() => {
    const classes = new Map(
      data.medications.map((m) => [m.id, getMedicationCategories(m)]),
    );
    const groups = new Map<string, Intake[]>();
    for (const intake of dayIntakes(data, day).sort(
      (a, b) => Date.parse(b.takenAt) - Date.parse(a.takenAt),
    )) {
      const keys = [
        intake.medicationId,
        ...(classes.get(intake.medicationId) ?? emptyEntries).map(
          (c) => "class:" + c,
        ),
      ];
      for (const key of keys) {
        const group = groups.get(key);
        if (group) group.push(intake);
        else groups.set(key, [intake]);
      }
    }
    return groups;
  }, [data, day]);
  const now = useJournalClock();
  const { store } = useJournalWorkspace();
  const drafts = useWorkspaceSnapshot(store, (snapshot) => snapshot.drafts);
  const today = now ? dayKey(now, data.settings.timezone) : day;
  const contributions = useMemo(
    () => goalRecapDrafts(data, day, drafts, today),
    [data, day, drafts, today],
  );
  const orderedRows = useMemo(
    () =>
      directory
        ? rows
        : [...rows].sort(
            (a, b) =>
              loggedProgress(b) - loggedProgress(a) ||
              a.name.localeCompare(b.name) ||
              a.key.localeCompare(b.key),
          ),
    [rows, directory],
  );
  function renderCard(reading: DayGoalReading) {
    return (
      <GoalCard
        key={reading.key}
        data={data}
        reading={reading}
        day={day}
        entries={
          entries.get(
            reading.goal.category
              ? "class:" + reading.goal.category
              : reading.goal.medicationId,
          ) ?? emptyEntries
        }
        draft={contributions.get(reading.key) ?? noDraftContribution}
        onNavigate={onNavigate}
        directory={directory}
      />
    );
  }
  const headingId = useId();
  return (
    <div
      className={styles.groups}
      style={journalDashboardPaint(data.medications)}
      data-goal-recap
      data-directory={directory || undefined}
    >
      {directory ? (
        rows.length > 0 && <GoalRecapOverview rows={rows} />
      ) : (
        <GoalCheckInHeader
          day={day}
          rows={rows}
          entryCount={dayIntakeCount(data, day)}
        />
      )}
      {!directory && rows.length > 0 && (
        <div className={styles.progressList}>{orderedRows.map(renderCard)}</div>
      )}
      {directory &&
        [false, true].map((byClass) => {
          const group = rows.filter(
            (r) => Boolean(r.goal.category) === byClass,
          );
          if (!group.length) return null;
          return (
            <section
              key={String(byClass)}
              className={styles.sheet}
              data-scope={byClass ? "class" : "medication"}
              aria-label={byClass ? "Class goals" : "Medication goals"}
            >
              <DialogSubsectionHeader
                headingId={headingId + (byClass ? "-classes" : "-medications")}
                caption={
                  byClass ? (
                    <>
                      <Layers2 />
                      Class goals
                    </>
                  ) : (
                    <>
                      <Pill />
                      Medication goals
                    </>
                  )
                }
                detail={
                  group.length + (group.length === 1 ? " goal" : " goals")
                }
              />
              {group.map(renderCard)}
            </section>
          );
        })}
      {!rows.length && (
        <p className={styles.empty}>
          No goals were set for this tracking day. Open Manage goals to choose a
          medication or class and set a daily maximum.
        </p>
      )}
      {!directory && (
        <footer className={styles.recapFooter}>
          <p>
            One intake can count toward both a medication goal and a category
            goal. Editing that entry updates both totals. Open Manage goals to
            review or change a daily maximum.
          </p>
          <DialogFooterNavigation>
            <DialogFooterLink
              icon={SlidersHorizontal}
              href="/goals"
              onNavigate={onNavigate}
            >
              Manage goals
            </DialogFooterLink>
          </DialogFooterNavigation>
        </footer>
      )}
    </div>
  );
}
