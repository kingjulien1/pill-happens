import { unitLabel, type GoalUnit } from "@/lib/goal-target";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  CircleDashed,
  Equal,
  FlagTriangleRight,
} from "lucide-react";
import { formatDose } from "@/lib/domain";
import { goalLabels, goalStatus, type GoalStatus } from "@/lib/goal-progress";
import styles from "./goal-progress.module.css";

const signs = {
  within: Check,
  at: Equal,
  above: FlagTriangleRight,
  unlogged: CircleDashed,
};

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
  projected = false,
  href,
}: {
  name: string;
  total: number | null;
  limit: number;
  unit: GoalUnit;
  projected?: boolean;
  href?: string;
}) {
  const status = goalStatus(total, limit);
  const fill =
    limit > 0 ? Math.min(100, ((total ?? 0) / limit) * 100) : total ? 100 : 0;
  return (
    <div className={styles.reading} data-status={status} data-goal-reading>
      <div className={styles.top}>
        <strong>
          {href ? (
            <Link href={href}>
              {name}
              <ArrowUpRight size={12} />
            </Link>
          ) : (
            name
          )}
        </strong>
        <GoalBadge status={status} />
      </div>
      <div className={styles.figures}>
        <span>
          <b>{total === null ? "—" : formatDose(total)}</b>{" "}
          {unitLabel(unit, total)} {projected ? "if saved" : "logged"}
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
