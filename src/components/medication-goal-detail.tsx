import Link from "next/link";
import { useMemo, type CSSProperties } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import type { AppData, Medication } from "@/lib/domain";
import { goalHistory, type DayGoalReading } from "@/lib/goal-progress";
import { goalHref, goalPlanKey } from "@/lib/goal-target";
import { colorContrast, mixAppColors } from "@/lib/app-theme";
import {
  intakeLaunchFace,
  journalDashboardPaint,
} from "@/lib/today-control-paint";
import { DialogFooterNavigation } from "./dialog-footer-navigation";
import { GoalJourney } from "./goal-journey";
import { IntakeHeart } from "./intake-heart";
import { MedicationCard } from "./medication-card";
import { MedicationCardDose } from "./medication-card-dose";
import theme from "./goals-page.module.css";
import styles from "./medication-goal-detail.module.css";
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
  const checkpointFace = mixAppColors(
    intakeLaunchFace(data.medications),
    "#160f1f",
    0.67,
  );
  return (
    <div
      className={`${theme.theme} ${styles.detail}`}
      style={
        {
          ...journalDashboardPaint(data.medications),
          "--checkpoint-ink":
            colorContrast(checkpointFace, "#15101c") >= 4.5
              ? "#15101c"
              : "#ffffff",
        } as CSSProperties
      }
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
