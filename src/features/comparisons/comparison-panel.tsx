"use client";

import { useMemo, useState, type FormEvent } from "react";
import { SlidersHorizontal, Scale, LockKeyhole } from "lucide-react";
import { useJournal } from "@/providers/journal-provider";
import {
  formatDose,
  isValidDayKey,
  toLocalInput,
  type AppData,
} from "@/lib/domain";
import { getMedicationCategory } from "@/features/medications/lib/medication-categories";
import {
  comparisonRows,
  comparisonTotal,
  displayRange,
  type ComparisonGoal,
} from "./comparison";
import { references, hse, groups, type ComparisonGroup } from "./references";
import styles from "./comparison.module.css";

export function ComparisonPanel({
  data,
  today,
}: {
  data: AppData;
  today: string;
}) {
  const [group, setGroup] = useState<ComparisonGroup>("benzodiazepine");
  const [selectedDay, setDay] = useState("");
  const day = selectedDay || today;
  const rows = useMemo(
    () => comparisonRows(data, day, group),
    [data, day, group],
  );
  const total = comparisonTotal(rows);
  const known = rows.length - total.missing;
  const goal = data.comparisonGoals?.find((item) => item.group === group);
  const reference = references[group];
  return (
    <section
      id="dose-comparisons"
      className={styles.panel}
      aria-labelledby="comparison-heading"
    >
      <h2 id="comparison-heading">
        <Scale aria-hidden="true" /> Dose comparisons
      </h2>
      <div className={styles.fields}>
        <label>
          Medication category
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value as ComparisonGroup)}
          >
            {groups.map((key) => (
              <option value={key} key={key}>
                {getMedicationCategory(key).label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tracking day
          <input
            type="date"
            value={day}
            max={today}
            onChange={(e) =>
              setDay(isValidDayKey(e.target.value) ? e.target.value : "")
            }
          />
        </label>
      </div>
      <small>
        Each tracking day runs from 06:00 to 06:00 in {data.settings.timezone}.
      </small>
      <div aria-live="polite" className={styles.reading}>
        <small>
          {known
            ? total.missing
              ? "Comparable entries only"
              : "Recorded total"
            : "Recorded total"}
        </small>
        <strong>
          {known ? displayRange(total) : "—"} <span>{reference.unit}</span>
        </strong>
        <span>
          {rows.length
            ? known + " of " + rows.length + " entries comparable"
            : "No entries in this category on this tracking day."}
        </span>
        {goal && (
          <span>
            Current daily goal · {formatDose(goal.limit)} {reference.unit}
            {goal.reviewLock ? " · Review lock on" : ""}
          </span>
        )}
      </div>
      <p>
        {group === "benzodiazepine"
          ? "Approximate oral diazepam equivalents. Individual effects and duration vary."
          : "Defined daily doses (DDD) measure recorded use. Equal DDD values can have different effects."}{" "}
        Use these figures for your journal. Follow your prescribed dose and
        timing.
      </p>
      {rows.length > 0 && (
        <details>
          <summary>Review recorded intakes ({rows.length})</summary>
          <ul>
            {rows.map(({ entry, amount, mg, legacy }) => (
              <li key={entry.id}>
                <span>
                  {entry.medicationName} · {formatDose(mg)} mg
                  <small>
                    {new Date(entry.takenAt).toLocaleTimeString("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: data.settings.timezone,
                    })}
                    {toLocalInput(entry.takenAt, data.settings.timezone).slice(
                      0,
                      10,
                    ) !== day && " · following morning"}
                    {legacy && " · Based on current library details"}
                  </small>
                </span>
                <span>
                  {amount
                    ? displayRange(amount) + " " + reference.unit
                    : entry.route !== "oral"
                      ? "Needs a recorded oral route"
                      : "No reference for this ingredient"}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <details>
        <summary>Ingredients and sources</summary>
        <p>
          Matches the recorded category, swallowed route and single active
          ingredient. New entries keep their reference details. Older entries
          use the linked library record.
        </p>
        <p>{Object.keys(reference.amounts).sort().join(", ")}.</p>
        <a href={reference.source}>
          {group === "benzodiazepine"
            ? "NHS Specialist Pharmacy Service"
            : "WHO Collaborating Centre · oral DDD table"}
        </a>
        {group === "benzodiazepine" && (
          <>
            {" "}
            · <a href={hse}>HSE · bromazepam range</a>
          </>
        )}
      </details>
      <GoalEditor key={group} group={group} goal={goal} />
    </section>
  );
}

function GoalEditor({
  group,
  goal,
}: {
  group: ComparisonGroup;
  goal?: ComparisonGoal;
}) {
  const { mutate, busy, refresh } = useJournal();
  const [limit, setLimit] = useState(goal ? String(goal.limit) : "");
  const [reviewLock, setLock] = useState(goal?.reviewLock ?? false);
  const [message, setMessage] = useState("");
  async function save(next: { limit: number; reviewLock: boolean } | null) {
    try {
      await mutate(
        "comparison-goals",
        { group, previous: goal ?? null, next },
        "POST",
        false,
      );
      if (!next) {
        setLimit("");
        setLock(false);
      }
      setMessage(next ? "Goal saved." : "Goal removed.");
    } catch (reason) {
      setMessage(
        reason instanceof Error ? reason.message : "Could not save your goal.",
      );
      await refresh();
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    void save({ limit: Number(limit), reviewLock });
  }
  return (
    <details>
      <summary>
        <SlidersHorizontal size={16} />{" "}
        {goal ? "Edit comparison goal" : "Set a comparison goal"}
      </summary>
      <form className={styles.editor} onSubmit={submit}>
        <label>
          Daily review threshold ({references[group].unit})
          <input
            type="number"
            step="any"
            required
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
          />
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={reviewLock}
            onChange={(e) => setLock(e.target.checked)}
          />
          <LockKeyhole size={15} /> Ask me to review before logging
        </label>
        <small>
          Applies to this category when a tracking day reaches the threshold,
          including the upper end of a range, or includes an entry without a
          comparable value. You can always confirm a dose already taken.
        </small>
        <div>
          <button disabled={busy || !(Number(limit) > 0)}>Save goal</button>{" "}
          {goal && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void save(null)}
            >
              Remove goal
            </button>
          )}
        </div>
        {message && <small role="status">{message}</small>}
      </form>
    </details>
  );
}
