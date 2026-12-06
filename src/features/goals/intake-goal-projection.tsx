import { ChartPie, Orbit } from "lucide-react";
import { MedicationIcon } from "@/features/medications/medication-icon";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { SubjectGoalCheckIn } from "./day-goals";
import { formatDose, type AppData, type Medication } from "@/lib/domain";
import { seriesSubject, shortGoalDate, type ProjectedGoalReading } from "./lib/goal-progress";
import { goalLimit, goalUnit, unitLabel } from "./lib/goal-target";
import { GoalReadingList } from "./goal-progress";
import { StatisticBar, percentLabel } from "@/components/statistics/statistic-bar";
import styles from "./intake-goal-projection.module.css";

function ProjectionRow({ reading, medication, name }: { reading: ProjectedGoalReading; medication?: Medication; name: string }) {
  const { goal, amount, savedAmount, draftAmount } = reading;
  const heading = goal.category ? reading.name + " goal" : "Goals after this save";
  const unit = goalUnit(goal);
  const limit = goalLimit(goal);
  const difference = Number((limit - amount).toFixed(8));
  const over = difference < 0;
  const extent = Math.max(limit, amount);
  const amountLabel = (value: number) => (
    <>{formatDose(value)} <small>{unitLabel(unit, value)}</small></>
  );
  return (
    <div className={styles.row} data-projected-goal={reading.key}>
      <header className={styles.heading}>
        <h3><Orbit aria-hidden="true" /><span title={heading}>{heading}</span></h3>
        <span className={styles.subject}>
          <MedicationIcon small className={styles.medIcon} color={medication?.color} icon={medication?.icon} rotation={medication?.iconRotation} />
          <b className={styles.name} title={name}>{name}</b>
        </span>
        <span className={styles.figures}>
          <span aria-hidden="true">·</span>
          <span className={styles.total} aria-label={`Projected ${formatDose(amount)} of ${formatDose(limit)} ${unitLabel(unit, limit)}`}>
            <strong>{formatDose(amount)}</strong>/<strong>{formatDose(limit)}</strong> {unitLabel(unit, limit)}
          </span>
        </span>
      </header>
      <div className={styles.chart}>
        <StatisticBar
          label={`${name}, ${formatDose(amount)} of ${formatDose(limit)} ${unitLabel(unit, limit)}`}
          height=".48rem"
          maximum={extent}
          marker={over ? limit : undefined}
          segments={[
            { label: "Logged", value: savedAmount, display: amountLabel(savedAmount) },
            { label: "Draft", value: draftAmount, display: <>+{amountLabel(draftAmount)}</> },
            {
              label: over ? "Over" : "Left",
              value: Math.max(0, difference),
              display: amountLabel(Math.abs(difference)),
            },
          ]}
        />
      </div>
      <p className={styles.stat}>
        <ChartPie strokeWidth={2.5} aria-hidden="true" />
        <span>
          {limit > 0
            ? `This intake accounts for ${percentLabel(draftAmount / limit)} of your daily goal.`
            : `Your daily goal is 0 ${unitLabel(unit, 0)}. Saving would bring the total to ${formatDose(amount)} ${unitLabel(unit, amount)}.`}
        </span>
      </p>
    </div>
  );
}

export function IntakeGoalProjection({
  readings,
  data,
  day,
  editing,
  medication,
  name,
  onNavigateAway,
}: {
  readings: ProjectedGoalReading[];
  data: AppData;
  day: string;
  editing: boolean;
  medication?: Medication;
  name: string;
  onNavigateAway: () => void;
}) {
  const medicationGoal = readings.find((row) => !row.goal.category);
  const subjects = medicationGoal
    ? [seriesSubject(medicationGoal.key)]
    : [...new Set(readings.map((row) => seriesSubject(row.key)))];
  return (
    <DialogSubsection
      caption="Daily goals"
      context="Save preview"
      detail={shortGoalDate(day)}
      description={editing
        ? "See where your edited dose would put each total. The entry you opened is counted once."
        : "See how much this dose would add to each goal and how much room would remain for the day."}
    >
      <div className={styles.panel} data-intake-goal-projection>
        <GoalReadingList
          readings={readings}
          renderRow={(reading) => (
            <ProjectionRow key={reading.key} reading={reading} medication={medication} name={name} />
          )}
        />
        <div className={styles.subjectTriggers}>
          {subjects.map((subject) => (
            <SubjectGoalCheckIn key={subject} data={data} day={day} subject={subject} onNavigateAway={onNavigateAway} />
          ))}
        </div>
      </div>
    </DialogSubsection>
  );
}
