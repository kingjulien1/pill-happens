import { goalDayReadings, seriesSubject } from "./goal-progress";
import { type AppData } from "@/lib/domain";
import { type TimingScope } from "@/features/timing-rules/timing-rules";

export type ReceiptGoalScope = { scope: TimingScope; target: string };

export function receiptGoalHref(day: string, subject: ReceiptGoalScope) {
  return "/goals?" + new URLSearchParams({ day, checkIn: subject.scope, target: subject.target });
}

/** Goals can have quantity and mg plans for the same subject. A type review
 * includes the individual plans of its members, each with its own limit. */
export function receiptGoalReadings(data: AppData, day: string, { scope, target }: ReceiptGoalScope) {
  return goalDayReadings(data, day).filter((row) => {
    if (scope === "type") return row.medication?.form === target;
    return seriesSubject(row.key) === (scope === "category" ? "class:" + target : target);
  });
}
