"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useId,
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
  History,
  ListOrdered,
  Orbit,
  Sprout,
} from "lucide-react";
import { goalLimit, goalUnit, goalHref, unitLabel } from "@/lib/goal-target";
import { MedicationCategoryIcon } from "./medication-category-icon";
import { formatDose, toLocalInput, type AppData } from "@/lib/domain";
import {
  goalDayReadings,
  seriesSubject,
  goalIntakesBySubject,
  type GoalIntake,
} from "@/lib/goal-progress";
import { intakeNotificationSnapshot } from "@/lib/notification-change-preview";
import { intakeLaunchFace } from "@/lib/today-control-paint";
import { CheckInSection } from "./check-in-section";
import { GoalBadge } from "./goal-progress";
import { MedicationIcon } from "./medication-icon";
import { MedicationPreview } from "./notification-medication-preview";
import styles from "./day-goals.module.css";

type Reading = ReturnType<typeof goalDayReadings>[number];
const initialEntries = 2;

function MedicationRecap({
  reading,
  medications,
  logs,
  day,
  dayPath,
  timeZone,
}: {
  reading: Reading;
  medications: ReadonlyMap<string, AppData["medications"][number]>;
  logs: GoalIntake[];
  day: string;
  dayPath: string;
  timeZone: string;
}) {
  const [visibleCount, setVisibleCount] = useState(initialEntries);
  const listId = useId();
  const { medication, name, goal, amount, status } = reading;
  const limit = goalLimit(goal);
  const unit = goalUnit(goal);
  const scale = Math.max(limit, amount ?? 0);
  const target = scale ? (limit / scale) * 100 : 0;
  const fill = scale ? ((amount ?? 0) / scale) * 100 : 0;
  const difference = amount === null ? null : Math.abs(amount - limit);

  return (
    <section
      className={styles.panel}
      data-goal-panel={reading.key}
      data-status={status}
      aria-label={name + " goal check-in"}
    >
      <header className={styles.identity}>
        {goal.category ? (
          <MedicationCategoryIcon category={goal.category} className="size-6" />
        ) : (
          <MedicationIcon
            icon={medication?.icon}
            color={medication?.color}
            rotation={medication?.iconRotation}
            small
            className={styles.medIcon}
          />
        )}
        <h4>
          <Link
            href={goalHref(reading.key, day)}
            aria-label={"View goal history for " + name}
          >
            {name}
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </h4>
        <GoalBadge status={status} />
      </header>

      <div className={styles.balance}>
        <dl className={styles.figures}>
          <div className={styles.logged}>
            <dt>Logged total</dt>
            <dd>
              {amount === null ? (
                <span aria-label="No intake logged">—</span>
              ) : (
                <>
                  {formatDose(amount)} <small>{unitLabel(unit, amount)}</small>
                </>
              )}
            </dd>
          </div>
          <div className={styles.target}>
            <dt>
              <Flag aria-hidden="true" /> Daily goal
            </dt>
            <dd>
              {formatDose(limit)} <small>{unitLabel(unit, limit)}</small>
            </dd>
          </div>
        </dl>
        <div className={styles.track} aria-hidden="true">
          <div className={styles.fill} style={{ width: fill + "%" }}>
            {status === "above" && (
              <i style={{ insetInlineStart: target + "%" }} />
            )}
          </div>
          <i
            className={styles.notch}
            style={{ insetInlineStart: target + "%" }}
          />
        </div>
        <p className={styles.delta}>
          {difference === null ? (
            "No intake recorded for this day."
          ) : difference === 0 ? (
            "Logged total matches your goal."
          ) : (
            <>
              <b>
                {formatDose(difference)} {unitLabel(unit, difference)}
              </b>{" "}
              {status === "above" ? "above" : "below"} your goal
            </>
          )}
        </p>
      </div>

      {logs.length > 0 && (
        <div className={styles.ledger}>
          <div className={styles.ledgerHead}>
            <h5>
              <History aria-hidden="true" /> Saved intakes <b>{logs.length}</b>
            </h5>
            {logs.length > 1 && <span>Latest first</span>}
          </div>
          <ol id={listId} className={styles.entries}>
            {logs.slice(0, visibleCount).map(({ entry, runningMg }, index) => {
              const running =
                unit === "intakes" ? logs.length - index : runningMg;
              const local = toLocalInput(entry.takenAt, timeZone);
              const nextMorning = local.slice(0, 10) !== day;
              return (
                <li key={entry.id}>
                  <MedicationPreview
                    record={intakeNotificationSnapshot(
                      entry,
                      medications.get(entry.medicationId),
                      timeZone,
                    )}
                  />
                  <div className={styles.entryFoot}>
                    <span>
                      <ListOrdered aria-hidden="true" /> Running total{" "}
                      <b>
                        {formatDose(running)} {unitLabel(unit, running)}
                      </b>
                    </span>
                    <Link
                      scroll={false}
                      prefetch={false}
                      href={
                        dayPath +
                        "?" +
                        new URLSearchParams({ intake: entry.id })
                      }
                      aria-label={`Find ${entry.medicationName} at ${local.slice(11)}${nextMorning ? " next morning" : ""} in the daily log`}
                    >
                      {nextMorning ? "Next morning" : "View log"}{" "}
                      <ArrowUpRight aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
          {logs.length > initialEntries && (
            <button
              type="button"
              className={styles.earlier}
              aria-controls={listId}
              aria-expanded={visibleCount > initialEntries}
              onClick={() =>
                setVisibleCount(
                  visibleCount >= logs.length
                    ? initialEntries
                    : visibleCount + 4,
                )
              }
            >
              {visibleCount >= logs.length
                ? "Show latest two"
                : `Show ${Math.min(4, logs.length - visibleCount)} earlier ${logs.length - visibleCount === 1 ? "intake" : "intakes"}`}
              <ChevronDown
                data-up={visibleCount >= logs.length || undefined}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      )}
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
  readings: Reading[];
}) {
  const pathname = usePathname();
  const dayPath = pathname === "/" ? "/" : "/history/" + day;
  const medications = useMemo(
    () => new Map(data.medications.map((m) => [m.id, m])),
    [data.medications],
  );
  const entries = useMemo(() => goalIntakesBySubject(data, day), [data, day]);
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
          medications={medications}
          logs={entries.get(seriesSubject(reading.key)) ?? []}
          day={day}
          dayPath={dayPath}
          timeZone={data.settings.timezone}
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

  // Measure after the intake cards mount and the dock's expanded clearance applies.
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
        description="Compare today’s logs with your medication and class goals. Each goal uses the unit you chose."
      >
        <GoalRecap data={data} day={day} readings={rows} />
      </CheckInSection>
    );
  if (!rows.length) return null;
  const within = rows.filter(
    (row) => row.status === "within" || row.status === "at",
  ).length;
  const above = rows.filter((row) => row.status === "above").length;
  const unlogged = rows.length - within - above;
  const counts = [
    within && within + " within goal",
    above && above + " above",
    unlogged && unlogged + " unlogged",
  ]
    .filter(Boolean)
    .join(" · ");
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
        <span>{counts}</span>
        <ChevronDown aria-hidden="true" />
      </summary>
      {open && <GoalRecap data={data} day={day} readings={rows} />}
    </details>
  );
}
