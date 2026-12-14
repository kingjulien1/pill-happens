import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Flag,
  Route,
} from "lucide-react";
import { NoteReferences } from "@/features/journal/note-references";
import { formatDay, formatDose, shiftDayKey, type Goal } from "@/lib/domain";
import { goalLimit, goalUnit, unitLabel } from "./lib/goal-target";
import styles from "./checkpoint-timeline.module.css";

const date = (key: string) =>
  formatDay(key, { weekday: undefined, month: "short", year: "numeric" });
const daysApart = (a: string, b: string) =>
  (Date.parse(b) - Date.parse(a)) / 86_400_000;

export type TimelineActions = {
  onAdd: (id?: string) => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
};

/** The first period is the base goal. Dates are inclusive tracking days, independent of DST. */
export function CheckpointTimeline({
  history,
  today,
  currentId,
  actions,
  canAdd,
  onInspect,
}: {
  history: Goal[];
  today: string;
  currentId?: string;
  actions: TimelineActions;
  canAdd: boolean;
  onInspect: (day: string) => void;
}) {
  const periods = history.slice().reverse();
  const peak = Math.max(1, ...periods.map(goalLimit));
  return (
    <section
      id="checkpoints"
      className={styles.timeline}
      aria-labelledby="goal-history-title"
    >
      <header>
        <h2 id="goal-history-title">
          <Route size={19} /> Checkpoints
        </h2>
        <small>{periods.length} saved</small>
      </header>
      <ol>
        {periods.map((goal, index) => {
          const next = periods[index + 1],
            previous = periods[index - 1];
          const replaced = next?.startsOn === goal.startsOn;
          const linked =
            next &&
            next.startsOn > goal.startsOn &&
            (!goal.endsOn || goal.autoEndsOn || goal.endsOn >= next.startsOn);
          const end = linked ? shiftDayKey(next.startsOn, -1) : goal.endsOn;
          const state = replaced
            ? "Replaced"
            : currentId === goal.id
              ? "Current"
              : goal.startsOn > today
                ? "Upcoming"
                : "Ended";
          const amount = goalLimit(goal),
            unit = unitLabel(goalUnit(goal), amount);
          const delta = previous
            ? Number((amount - goalLimit(previous)).toFixed(8))
            : 0;
          const duration =
            end && !replaced ? daysApart(goal.startsOn, end) + 1 : null;
          return (
            <li key={goal.id} data-state={state}>
              <details>
                <summary>
                  <span className={styles.meta}>
                    <b>{index ? `Checkpoint ${index}` : "Base goal"}</b>
                    <span>{state}</span>
                  </span>
                  <span className={styles.amount}>
                    {formatDose(amount)} <small>{unit} / day</small>
                    <ChevronDown size={14} />
                  </span>
                  <span className={styles.track} aria-hidden="true">
                    <i style={{ width: (amount / peak) * 100 + "%" }} />
                  </span>
                  <span className={styles.dates}>
                    <CalendarDays size={13} />
                    {date(goal.startsOn)}
                    {replaced ? "" : end ? " – " + date(end) : " onward"}
                  </span>
                  <span className={styles.meta}>
                    {previous
                      ? delta
                        ? `${formatDose(Math.abs(delta))} ${unitLabel(goalUnit(goal), Math.abs(delta))} ${delta < 0 ? "lower" : "higher"}`
                        : "Same maximum"
                      : "Starting maximum"}
                    {duration !== null && (
                      <span>
                        {duration} {duration === 1 ? "day" : "days"}
                      </span>
                    )}
                    {linked && <span>Auto-ended</span>}
                  </span>
                </summary>
                <div className={styles.tools}>
                  {goal.note && (
                    <p>
                      <NoteReferences value={goal.note} day={goal.startsOn} />
                    </p>
                  )}
                  <button type="button" onClick={() => actions.onEdit(goal.id)}>
                    Edit period
                  </button>
                  {!replaced && goal.startsOn <= today && (
                    <button
                      type="button"
                      onClick={() =>
                        onInspect(end && end < today ? end : today)
                      }
                    >
                      View chart
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => actions.onRemove(goal.id)}
                  >
                    Remove
                  </button>
                </div>
              </details>
            </li>
          );
        })}
      </ol>
      {canAdd && (
        <button
          type="button"
          className={styles.add}
          onClick={() => actions.onAdd(history[0].id)}
        >
          <Flag size={18} strokeWidth={2.5} /> Add a checkpoint{" "}
          <ArrowRight size={17} />
        </button>
      )}
      <p className={styles.help}>
        Choose a card for its note and actions. Each new checkpoint has its own
        dates and daily maximum.
      </p>
    </section>
  );
}
