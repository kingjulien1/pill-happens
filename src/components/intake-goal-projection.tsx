import { Orbit } from "lucide-react";
import type { ReactNode } from "react";
import { formatDose, type Medication } from "@/lib/domain";
import type { ProjectedGoalReading } from "@/lib/goal-progress";
import { goalLimit, goalUnit, unitLabel } from "@/lib/goal-target";
import { GoalReadingList } from "./goal-progress";
import { MedicationIcon } from "./medication-icon";
import sectionStyles from "./check-in-section.module.css";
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
        <span>{goal.category ? reading.name : "Daily goal"}</span>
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
  medication,
  name,
  children,
}: {
  readings: ProjectedGoalReading[];
  medication?: Medication;
  name: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`${sectionStyles.frame} ${styles.panel}`}
      aria-label="Goals after this save"
      data-intake-goal-projection
    >
      <div className={styles.rim}>
        <div className={styles.content}>
          <header className={styles.heading}>
            <h3>
              <Orbit aria-hidden="true" />
              Goals after this save
            </h3>
            <span className={styles.subject}>
              <MedicationIcon
                small
                className={styles.medIcon}
                color={medication?.color}
                icon={medication?.icon}
                rotation={medication?.iconRotation}
              />
              <b>{name}</b>
            </span>
          </header>
          <GoalReadingList
            readings={readings}
            renderRow={(reading) => (
              <ProjectionRow key={reading.key} reading={reading} />
            )}
          />
          {children}
        </div>
      </div>
    </section>
  );
}
