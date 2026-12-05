import { ChartPie, Orbit } from "lucide-react";
import { MedicationIcon } from "./medication-icon";
import { DialogSubsection } from "./check-in-section";
import { SubjectGoalCheckIn } from "./day-goals";
import { formatDose, type AppData, type Medication } from "@/lib/domain";
import { seriesSubject, shortGoalDate, type ProjectedGoalReading } from "@/lib/goal-progress";
import { goalLimit, goalUnit, unitLabel } from "@/lib/goal-target";
import { GoalReadingList } from "./goal-progress";
import styles from "./intake-goal-projection.module.css";

function percentLabel(share: number) {
  const rounded = Math.round(share * 100);
  if (share === 0) return "0%";
  if (rounded === 0) return "<1%";
  if (rounded === 100 && share < 1) return ">99%";
  return rounded + "%";
}

function ProjectionRow({ reading, medication, name }: { reading: ProjectedGoalReading; medication?: Medication; name: string }) {
  const { goal, amount, savedAmount, draftAmount } = reading;
  const heading = goal.category ? reading.name + " goal" : "Goals after this save";
  const unit = goalUnit(goal);
  const limit = goalLimit(goal);
  const difference = Number((limit - amount).toFixed(8));
  const over = difference < 0;
  const extent = Math.max(limit, amount);
  const parts = [
    { tone: "logged", label: "Logged", value: savedAmount },
    { tone: "draft", label: "Draft", value: draftAmount },
    { tone: "unused", label: "Left", value: Math.max(0, difference) },
  ];
  const visible = parts.filter((p) => p.value > 0);
  let position = 0;
  const slices = visible.map((part) => {
    const share = part.value / extent;
    const center = position + share / 2;
    position += share;
    return { ...part, share, center };
  });
  // Give a narrow middle slice its own line when its label would crowd a neighbor.
  const stagger =
    !over &&
    slices.length === 3 &&
    (slices[1].share < 0.14 ||
      slices[1].center - slices[0].center < 0.19 ||
      slices[2].center - slices[1].center < 0.19);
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
      <div
        className={styles.chart}
        data-stagger={stagger || undefined}
        aria-hidden="true"
      >
        <div className={styles.track}>
          {slices.map((p) => (
            <i key={p.tone} data-tone={p.tone} style={{ flexGrow: p.share * 100 }} />
          ))}
        </div>
        {over && (
          <>
            <span
              className={styles.limit}
              style={{ insetInlineStart: (100 * limit) / extent + "%" }}
            />
          </>
        )}
        {slices.map((p, i) => (
            <span
              key={p.tone}
              className={styles.percent}
              data-tone={p.tone}
              data-raised={(stagger && i === 1) || undefined}
              style={{
                insetInlineStart: `clamp(1rem, ${p.center * 100}%, calc(100% - 1rem))`,
              }}
            >
              {percentLabel(p.share)}
            </span>
          ))}
      </div>
      <dl className={styles.legend}>
        {parts.map(({ tone, label, value }) => {
          const excess = over && tone === "unused";
          return (
            <div key={tone} data-tone={excess ? "over" : tone}>
              <dt>
                <i />
                {excess ? "Over" : label}
              </dt>
              <dd>
                {tone === "draft" ? "+" : ""}
                {formatDose(excess ? -difference : value)}{" "}
                <small>{unitLabel(unit, excess ? -difference : value)}</small>
              </dd>
            </div>
          );
        })}
      </dl>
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
        <hr className={styles.triggerDivider} />
        <div className={styles.subjectTriggers}>
          {subjects.map((subject) => (
            <SubjectGoalCheckIn key={subject} data={data} day={day} subject={subject} onNavigateAway={onNavigateAway} />
          ))}
        </div>
      </div>
    </DialogSubsection>
  );
}
