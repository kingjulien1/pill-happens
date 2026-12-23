import { MedicationIcon } from "@/features/medications/medication-icon";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { SubjectGoalCheckIn } from "./day-goals";
import { formatDose, type AppData, type Medication } from "@/lib/domain";
import { seriesSubject, type ProjectedGoalReading } from "./lib/goal-progress";
import { goalLimit, goalUnit, unitLabel } from "./lib/goal-target";
import { GoalReadingList } from "./goal-progress";
import { StatisticBar } from "@/components/statistics/statistic-bar";
import styles from "./intake-goal-projection.module.css";

function ProjectionRow({ reading, medication, name }: { reading: ProjectedGoalReading; medication?: Medication; name: string }) {
  const { goal, amount, savedAmount, draftAmount } = reading;
  const heading = goal.category ? reading.name + " goal" : "Goals after this save";
  const unit = goalUnit(goal);
  const limit = goalLimit(goal);
  const difference = Number((limit - amount).toFixed(8));
  const over = difference < 0;
  const extent = Math.max(limit, amount);
  const loggedWithin = Math.min(savedAmount, limit);
  const draftWithin = Math.min(draftAmount, Math.max(0, limit - loggedWithin));
  const amountLabel = (value: number) => (
    <>{formatDose(value)} <small>{unitLabel(unit, value)}</small></>
  );
  return (
    <div className={styles.row} data-projected-goal={reading.key}>
      <header className={styles.heading}>
        <h3>
          <span title={heading}>{heading}</span>
          <small className={styles.limitLabel}><span aria-hidden="true">·</span> Daily limit</small>
        </h3>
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
          segments={[
            { label: "Logged", value: loggedWithin, display: amountLabel(loggedWithin) },
            { label: "Draft", value: draftWithin, display: <>+{amountLabel(draftWithin)}</> },
            {
              label: over ? "Over" : "Left",
              value: Math.abs(difference),
              display: amountLabel(Math.abs(difference)),
            },
          ]}
        />
      </div>
    </div>
  );
}

/** Summarize the result of saving. Goals with different units stay independent. */
function projectedStatus(readings: ProjectedGoalReading[]) {
  if (readings.length === 1) {
    const { goal, amount } = readings[0];
    const remaining = Number((goalLimit(goal) - amount).toFixed(8));
    if (remaining === 0) return "At daily limit";
    const distance = Math.abs(remaining);
    return `${formatDose(distance)} ${unitLabel(goalUnit(goal), distance)} ${remaining < 0 ? "over" : "left"}`;
  }
  const within = readings.filter(({ status }) => status === "within" || status === "at").length;
  return `${within} of ${readings.length} within limit`;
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
      abbreviate={false}
      caption="Daily goals"
      detail={<strong data-intake-section-context="goals" className={styles.projectedStatus}>{projectedStatus(readings)}</strong>}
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
