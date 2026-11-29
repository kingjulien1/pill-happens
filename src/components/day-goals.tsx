"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  ChevronDown,
  Flag,
  Orbit,
  Sprout,
} from "lucide-react";
import { goalLimit, goalUnit, goalHref, unitLabel } from "@/lib/goal-target";
import { MedicationCategoryIcon } from "./medication-category-icon";
import { formatDose, type AppData } from "@/lib/domain";
import {
  goalDayReadings,
  goalDaySummary,
  type DayGoalReading,
} from "@/lib/goal-progress";
import { intakeLaunchFace } from "@/lib/today-control-paint";
import { CheckInSection } from "./check-in-section";
import { GoalBadge } from "./goal-progress";
import { MedicationIcon } from "./medication-icon";
import styles from "./day-goals.module.css";

export function GoalMeter({
  amount,
  limit,
}: {
  amount: number | null;
  limit: number;
}) {
  const scale = Math.max(limit, amount ?? 0);
  const target = scale ? (limit / scale) * 100 : 0;
  const fill = scale ? ((amount ?? 0) / scale) * 100 : 0;
  return (
    <div className={styles.track} aria-hidden="true">
      <div className={styles.fill} style={{ width: fill + "%" }}>
        {amount !== null && amount > limit && (
          <i style={{ insetInlineStart: target + "%" }} />
        )}
      </div>
      <i className={styles.notch} style={{ insetInlineStart: target + "%" }} />
    </div>
  );
}

function MedicationRecap({
  reading,
  day,
}: {
  reading: DayGoalReading;
  day: string;
}) {
  const { medication, name, goal, amount, status } = reading;
  const limit = goalLimit(goal);
  const unit = goalUnit(goal);
  const difference = amount === null ? null : Math.abs(amount - limit);

  return (
    <section
      className={styles.panel}
      data-goal-panel={reading.key}
      data-status={status}
      aria-label={name + " goal check-in"}
    >
      <div className={styles.balance}>
        <div className={styles.figures}>
          <dl className={styles.logged}>
            <dt>{goal.category ? "Class total logged" : "Logged total"}</dt>
            <dd>
              {amount === null ? (
                <span aria-label="No intake logged">—</span>
              ) : (
                <>
                  {formatDose(amount)} <small>{unitLabel(unit, amount)}</small>
                </>
              )}
            </dd>
          </dl>
          <header className={styles.identity}>
            <h4>
              <Link
                href={goalHref(reading.key, day)}
                aria-label={`View ${name} goal history in ${unit}`}
              >
                {goal.category ? (
                  <MedicationCategoryIcon
                    category={goal.category}
                    className="size-5"
                  />
                ) : (
                  <MedicationIcon
                    icon={medication?.icon}
                    color={medication?.color}
                    rotation={medication?.iconRotation}
                    small
                    className={styles.medIcon}
                  />
                )}
                <span>{name}</span>
                <ArrowUpRight aria-hidden="true" size={12} />
              </Link>
            </h4>
            <GoalBadge status={status} />
          </header>
        </div>
        <GoalMeter amount={amount} limit={limit} />
        <div className={styles.comparison}>
          <span className={styles.target}>
            <Flag aria-hidden="true" /> Daily goal{" "}
            <b>
              {formatDose(limit)} {unitLabel(unit, limit)}
            </b>
          </span>
          <p className={styles.delta}>
            {difference === null ? (
              "No logs this day"
            ) : difference === 0 ? (
              "Matches your goal"
            ) : (
              <>
                <b>
                  {formatDose(difference)} {unitLabel(unit, difference)}
                </b>{" "}
                {status === "above" ? "above" : "below"} goal
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

function GoalRecap({
  data,
  day,
  readings,
}: {
  data: AppData;
  day: string;
  readings: DayGoalReading[];
}) {
  return (
    <div
      className={styles.recap}
      style={
        { "--goal-face": intakeLaunchFace(data.medications) } as CSSProperties
      }
    >
      {readings.map((reading) => (
        <MedicationRecap
          key={day + reading.goal.id}
          reading={reading}
          day={day}
        />
      ))}
      <footer className={styles.footer}>
        {readings.length === 0 && (
          <p>No medication goals were in effect on this day.</p>
        )}
        <Link href="/goals">
          <ChartNoAxesCombined aria-hidden="true" /> View all goals{" "}
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </footer>
    </div>
  );
}

export function DayGoals({
  data,
  day,
  evening = false,
}: {
  data: AppData;
  day: string;
  evening?: boolean;
}) {
  const rows = useMemo(() => goalDayReadings(data, day), [data, day]);
  const [open, setOpen] = useState(false);
  const disclosure = useRef<HTMLDetailsElement>(null);

  // Measure after the totals mount and the dock's expanded clearance applies.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const page = document.scrollingElement;
      if (!disclosure.current?.open || !page) return;
      window.scrollTo({
        top: page.scrollHeight,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  if (evening)
    return (
      <CheckInSection
        headingId="evening-goal-check-in"
        caption={
          <>
            <Sprout />
            Your Goal Check-In
          </>
        }
        context="Day in review"
        description="See the day’s logged total beside each medication or class goal."
      >
        <GoalRecap data={data} day={day} readings={rows} />
      </CheckInSection>
    );
  if (!rows.length) return null;
  const { label } = goalDaySummary(rows);
  return (
    <details
      ref={disclosure}
      className={styles.digest}
      data-day-goals
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        <Orbit aria-hidden="true" />
        <strong>Goal check-in</strong>
        <span>{label}</span>
        <ChevronDown aria-hidden="true" />
      </summary>
      {open && <GoalRecap data={data} day={day} readings={rows} />}
    </details>
  );
}
