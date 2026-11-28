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
  totalMg,
  limitMg,
  projected = false,
  href,
}: {
  name: string;
  totalMg: number | null;
  limitMg: number;
  projected?: boolean;
  href?: string;
}) {
  const status = goalStatus(totalMg, limitMg);
  const fill =
    limitMg > 0
      ? Math.min(100, ((totalMg ?? 0) / limitMg) * 100)
      : totalMg
        ? 100
        : 0;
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
          <b>{totalMg === null ? "—" : formatDose(totalMg)}</b> mg{" "}
          {projected ? "if saved" : "logged"}
        </span>
        <span>
          Goal <b>{formatDose(limitMg)}</b> mg
        </span>
      </div>
      <div className={styles.track} aria-hidden="true">
        <i style={{ width: fill + "%" }} />
      </div>
    </div>
  );
}
