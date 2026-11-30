import { CheckInSection } from "./check-in-section";
import { DayGoals } from "./day-goals";
import { formatDose, type AppData } from "@/lib/domain";
import { seriesSubject, shortGoalDate, type ProjectedGoalReading } from "@/lib/goal-progress";
import { goalLimit, goalUnit, unitLabel } from "@/lib/goal-target";
import { GoalReadingList } from "./goal-progress";
import styles from "./intake-goal-projection.module.css";

function percentLabel(share: number) {
  const rounded = Math.round(share * 100);
  if (rounded === 0) return "<1%";
  if (rounded === 100 && share < 1) return ">99%";
  return rounded + "%";
}

function ProjectionRow({ reading }: { reading: ProjectedGoalReading }) {
  const { goal, amount, savedAmount, draftAmount } = reading;
  const unit = goalUnit(goal);
  const limit = goalLimit(goal);
  const difference = Number((limit - amount).toFixed(8));
  const over = difference < 0;
  const extent = Math.max(limit, amount);
  const parts = [
    { tone: "logged", label: "Other logs", value: savedAmount },
    { tone: "draft", label: "This intake", value: draftAmount },
    { tone: "unused", label: "Remaining", value: Math.max(0, difference) },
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
      <div className={styles.target}>
        <span>{reading.name}</span>
        <span
          aria-label={`Projected ${formatDose(amount)} of ${formatDose(limit)} ${unitLabel(unit, limit)}`}
        >
          <b>{formatDose(amount)}</b> / {formatDose(limit)}{" "}
          {unitLabel(unit, limit)}
        </span>
      </div>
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
        {over ? (
          <>
            <span
              className={styles.limitLabel}
              style={{
                insetInlineStart: `clamp(1rem, ${(100 * limit) / extent}%, calc(100% - 1rem))`,
              }}
            >
              Goal
            </span>
            <span
              className={styles.limit}
              style={{ insetInlineStart: (100 * limit) / extent + "%" }}
            />
          </>
        ) : (
          slices.map((p, i) => (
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
          ))
        )}
      </div>
      <dl className={styles.legend}>
        {parts.map(({ tone, label, value }) => {
          const excess = over && tone === "unused";
          return (
            <div key={tone} data-tone={excess ? "over" : tone}>
              <dt>
                <i />
                {excess ? "Over goal" : label}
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
    </div>
  );
}

export function IntakeGoalProjection({
  readings,
  data,
  day,
  editing,
  onNavigateAway,
}: {
  readings: ProjectedGoalReading[];
  data: AppData;
  day: string;
  editing: boolean;
  onNavigateAway: () => void;
}) {
  const medicationGoal = readings.find((row) => !row.goal.category);
  const subjects = medicationGoal
    ? [seriesSubject(medicationGoal.key)]
    : [...new Set(readings.map((row) => seriesSubject(row.key)))];
  return (
    <CheckInSection
      caption="Goals after this save"
      context="Daily limits"
      detail={shortGoalDate(day)}
      description={editing
        ? "See where your edited dose would put each total. The entry you opened is counted once."
        : "See how much this dose would add to each goal and how much room would remain for the day."}
    >
      <div className={styles.panel} data-intake-goal-projection>
        <div className={styles.rim}>
          <div className={styles.content}>
            <GoalReadingList readings={readings} renderRow={(reading) => <ProjectionRow key={reading.key} reading={reading} />} />
          </div>
        </div>
        {subjects.map((subject) => (
          <div key={subject} className={styles.rim}>
            <DayGoals data={data} day={day} subject={subject} onNavigateAway={onNavigateAway} />
          </div>
        ))}
      </div>
    </CheckInSection>
  );
}
