import Link from "next/link";
import { useMemo } from "react";
import { BookOpen, ChartNoAxesCombined, ArrowUpRight } from "lucide-react";
import type { AppData, Medication } from "@/lib/domain";
import { goalHistory, type DayGoalReading } from "./lib/goal-progress";
import { dayKey, doseMg } from "@/lib/domain";
import { intakeDraftTimestamp, isIntakeFormDraft } from "@/features/intakes/lib/intake-form-draft";
import { MAX_INTAKE_QUANTITY } from "@/features/intakes/lib/intake-quantity";
import { useJournalWorkspace, useWorkspaceSnapshot } from "@/providers/journal-drafts";
import { goalHref, goalPlanKey } from "./lib/goal-target";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import { DialogFooterLink, DialogFooterNavigation } from "@/components/dialogs/dialog-footer-navigation";
import { GoalJourney } from "./goal-journey";
import { IntakeHeart } from "@/components/buttons/intake-heart";
import { MedicationCard } from "@/features/medications/cards/medication-card";
import { MedicationCardDose } from "@/features/medications/cards/medication-card-dose";
import theme from "./goals-page.module.css";
import styles from "./medication-goal-detail.module.css";
import checkIn from "@/features/check-ins/daily-check-in.module.css";

export function GoalSubjectDetail({
  data,
  day,
  medication,
  rows,
  onNavigate,
}: {
  data: AppData;
  day: string;
  medication?: Medication;
  rows: DayGoalReading[];
  onNavigate: () => void;
}) {
  const { store } = useJournalWorkspace();
  const drafts = useWorkspaceSnapshot(store, (snapshot) => snapshot.drafts);
  const matchingDrafts = Object.entries(drafts).flatMap(([key, record]) => {
    if (!medication || !key.startsWith("intake:") || key === "intake:timing" || !isIntakeFormDraft(record.value) || record.value.medicationId !== medication.id) return [];
    try {
      if (dayKey(intakeDraftTimestamp(record.value), data.settings.timezone) !== day) return [];
      const quantity = Number(record.value.quantity);
      const valid = record.value.quantity.trim() !== "" && Number.isFinite(quantity) && quantity > 0 && quantity <= MAX_INTAKE_QUANTITY;
      const original = key.startsWith("intake:edit:") ? data.intakes.find((entry) => entry.id === key.slice("intake:edit:".length)) : undefined;
      const previous = original && original.medicationId === medication.id && dayKey(original.takenAt, data.settings.timezone) === day ? original : undefined;
      return [{ amount: valid ? doseMg({ quantity, strengthMg: medication.strengthMg }) : null, quantity: valid ? quantity : null, previous }];
    } catch {
      return [];
    }
  });
  const plans = useMemo(
    () =>
      rows.map(({ key }) => ({
        key,
        history: goalHistory(
          data.goals.filter((goal) => goalPlanKey(goal) === key),
        ),
      })),
    [data.goals, rows],
  );
  return (
    <div
      className={`${theme.theme} ${styles.detail}`}
      style={journalDashboardPaint(data.medications)}
    >
      <div role="separator" className={checkIn.sectionDivider} />
      {plans.map(({ key, history }) => (
        <GoalJourney
          key={key}
          planKey={key}
          data={data}
          today={day}
          focusDay={day}
          history={history}
          intakeDrafts={drafts}
          draftSummary={medication && matchingDrafts.length ? {
            count: matchingDrafts.length,
            adjustment: matchingDrafts.every((draft) => draft.amount !== null)
              ? matchingDrafts.reduce((sum, draft) => sum + (draft.amount ?? 0) - (draft.previous ? doseMg(draft.previous) : 0), 0)
              : null,
            quantityAdjustment: matchingDrafts.every((draft) => draft.quantity !== null)
              ? matchingDrafts.reduce((sum, draft) => sum + (draft.quantity ?? 0) - (draft.previous?.quantity ?? 0), 0)
              : null,
          } : undefined}
          medicationCard={
            medication && (
              <MedicationCard
                readOnly
                data-medication-library-card={medication.id}
                medication={medication}
                name={medication.name}
                formPresentation="library"
                trailing={
                  <MedicationCardDose
                    source="default"
                    quantity={medication.defaultQuantity ?? 1}
                    strengthMg={medication.strengthMg}
                    form={medication.form}
                  />
                }
              />
            )
          }
          onNavigate={onNavigate}
        />
      ))}
      {medication && (
        <aside className={styles.nextSteps}>
          <BookOpen size={20} aria-hidden="true" />
          <h3>Follow up on a number</h3>
          <p>
            Open the day’s log to check a dose or correct an entry. Goal history
            shows when your daily maximum changed.
          </p>
          <Link href={`/history/${day}`} onNavigate={onNavigate}>
            View day log <ArrowUpRight size={14} />
          </Link>
        </aside>
      )}
      <DialogFooterNavigation>
        <DialogFooterLink
          icon={ChartNoAxesCombined}
          href={goalHref(rows[0].key, day)}
          onNavigate={onNavigate}
        >
          Goal history
        </DialogFooterLink>
      </DialogFooterNavigation>
      <p className={styles.farewell}>
        <IntakeHeart />A day is one point on the chart. Give yourself room for
        the next one.
      </p>
    </div>
  );
}
