import Link from "next/link";
import { useMemo } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import type { AppData, Medication } from "@/lib/domain";
import { goalHistory, type DayGoalReading } from "@/lib/goal-progress";
import { goalHref, goalPlanKey } from "@/lib/goal-target";
import { journalDashboardPaint } from "@/lib/today-control-paint";
import { DialogFooterNavigation } from "./dialog-footer-navigation";
import { GoalJourney } from "./goal-journey";
import { IntakeHeart } from "./intake-heart";
import { MedicationCard } from "./medication-card";
import { MedicationCardDose } from "./medication-card-dose";
import theme from "./goals-page.module.css";
import styles from "./medication-goal-detail.module.css";
import section from "./check-in-section.module.css";
import checkIn from "./daily-check-in.module.css";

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
      {medication && <div className={`${section.frame} ${styles.medicationFrame}`}>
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
      </div>}
      {plans.map(({ key, history }) => (
        <GoalJourney
          key={key}
          planKey={key}
          data={data}
          today={day}
          focusDay={day}
          history={history}
          onNavigate={onNavigate}
        />
      ))}
      <DialogFooterNavigation>
        <Link
          className={styles.history}
          href={goalHref(rows[0].key, day)}
          onNavigate={onNavigate}
        >
          <ChartNoAxesCombined size={15} /> Goal history
        </Link>
      </DialogFooterNavigation>
      <p className={styles.farewell}>
        <IntakeHeart />A day is one point on the chart. Give yourself room for
        the next one.
      </p>
    </div>
  );
}
