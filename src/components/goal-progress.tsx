import {
  goalHref,
  goalLimit,
  goalUnit,
  unitLabel,
  type GoalUnit,
} from "@/lib/goal-target";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  CircleDashed,
  Equal,
  FlagTriangleRight,
  ChevronDown,
  Layers2,
  Pill,
} from "lucide-react";
import { formatDose, type AppData } from "@/lib/domain";
import {
  goalDayReadings,
  goalLabels,
  goalStatus,
  type DayGoalReading,
  type GoalStatus,
} from "@/lib/goal-progress";
import { journalDashboardPaint } from "@/lib/today-control-paint";
import { GoalOrbit } from "./goal-orbit";
import checkInStyles from "./day-goals.module.css";
import styles from "./goal-progress.module.css";

const signs = {
  within: Check,
  at: Equal,
  above: FlagTriangleRight,
  unlogged: CircleDashed,
};

export function goalMedicationIcon(name: string, icon?: string) {
  return /^ritalin\b/i.test(name.trim()) ? "svg:color:ritalin" : icon;
}

export function GoalBadge({ status }: { status: GoalStatus }) {
  const Sign = signs[status];
  return (
    <span className={styles.badge} data-status={status}>
      <Sign aria-hidden="true" />
      {goalLabels[status]}
    </span>
  );
}

export function GoalReading({
  name,
  total,
  limit,
  unit,
  href,
  scope,
}: {
  name: string;
  total: number | null;
  limit: number;
  unit: GoalUnit;
  href?: string;
  scope?: "class" | "medication";
}) {
  const status = goalStatus(total, limit);
  const ScopeIcon = scope === "class" ? Layers2 : Pill;
  const fill =
    limit > 0 ? Math.min(100, ((total ?? 0) / limit) * 100) : total ? 100 : 0;
  return (
    <div className={styles.reading} data-status={status} data-goal-reading>
      <div className={styles.top}>
        <strong className={styles.name}>
          {scope && (
            <ScopeIcon
              aria-label={scope === "class" ? "Medication class" : "Medication"}
              role="img"
            />
          )}
          {href ? (
            <Link href={href} aria-label={`View ${name} goal in ${unit}`}>
              {name}
              <ArrowUpRight size={12} />
            </Link>
          ) : (
            name
          )}
          {scope === "class" && (
            <small className={styles.classLabel}>Class total</small>
          )}
        </strong>
        <GoalBadge status={status} />
      </div>
      <div className={styles.figures}>
        <span>
          <b>{total === null ? "—" : formatDose(total)}</b>{" "}
          {unitLabel(unit, total)} logged
        </span>
        <span>
          Goal <b>{formatDose(limit)}</b> {unitLabel(unit, limit)}
        </span>
      </div>
      <div className={styles.track} aria-hidden="true">
        <i style={{ width: fill + "%" }} />
      </div>
    </div>
  );
}

const statusOrder: Record<GoalStatus, number> = {
  above: 0,
  at: 1,
  within: 2,
  unlogged: 3,
};
const visibleGoalCount = 2;

export function GoalReadingList<T extends DayGoalReading>({
  readings,
  renderRow,
}: {
  readings: T[];
  renderRow: (reading: T) => ReactNode;
}) {
  const ordered = [...readings].sort(
    (a, b) => statusOrder[a.status] - statusOrder[b.status],
  );
  const remaining = ordered.length - visibleGoalCount;
  return (
    <>
      {ordered.slice(0, visibleGoalCount).map(renderRow)}
      {remaining > 0 && (
        <details className={styles.more}>
          <summary>
            <ChevronDown aria-hidden="true" />
            <span className={styles.closedText}>
              {remaining} more {remaining === 1 ? "goal" : "goals"}
            </span>
            <span className={styles.openText}>Show fewer goals</span>
          </summary>
          {ordered.slice(visibleGoalCount).map(renderRow)}
        </details>
      )}
    </>
  );
}

export function CompactGoalReadings({
  title,
  readings,
  medications,
  linkDay,
}: {
  title: string;
  readings: DayGoalReading[];
  medications: AppData["medications"];
  linkDay?: string;
}) {
  if (!readings.length) return null;
  function renderRow({ key, name, goal, amount }: DayGoalReading) {
    return (
      <GoalReading
        key={key}
        name={name}
        unit={goalUnit(goal)}
        limit={goalLimit(goal)}
        total={amount}
        scope={goal.category ? "class" : "medication"}
        href={linkDay ? goalHref(key, linkDay) : undefined}
      />
    );
  }
  return (
    <section
      className={checkInStyles.surface + " " + styles.compact}
      aria-label={title}
      data-compact-goals
      style={journalDashboardPaint(medications)}
    >
      <header className={styles.header}>
        <GoalOrbit viewport="above-intake-dock" />
        <h3>{title}</h3>
        <span className={checkInStyles.summary}>
          <b>{readings.length}</b> {readings.length === 1 ? "goal" : "goals"}
        </span>
      </header>
      <GoalReadingList readings={readings} renderRow={renderRow} />
    </section>
  );
}

export function CompactDayGoals({
  data,
  day,
  title,
  linked = true,
}: {
  data: AppData;
  day: string;
  title: string;
  linked?: boolean;
}) {
  return (
    <CompactGoalReadings
      title={title}
      medications={data.medications}
      readings={goalDayReadings(data, day)}
      linkDay={linked ? day : undefined}
    />
  );
}
