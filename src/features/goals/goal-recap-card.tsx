"use client";

import { compactText } from "@/lib/compact-text";
import { NoteReferences } from "@/features/journal/note-references";
import Link from "next/link";
import dynamic from "next/dynamic";
import { memo, useId, useState } from "react";
import {
  ArrowUpRight,
  CalendarRange,
  ListChecks,
  NotebookPen,
  ChartNoAxesCombined,
  ChevronDown,
} from "lucide-react";
import {
  doseMg,
  formatDose,
  toLocalInput,
  type AppData,
  type Intake,
} from "@/lib/domain";
import { goalHref, goalLimit, goalUnit, unitLabel } from "./lib/goal-target";
import {
  shortGoalDate,
  seriesSubject,
  type DayGoalReading,
} from "./lib/goal-progress";
import { MedicationGlyph } from "@/features/medications/medication-icon";
import { MedicationCategoryGlyph } from "@/features/medications/medication-category-glyph";
import { StatisticBar } from "@/components/statistics/statistic-bar";
import { GoalBadge } from "./goal-progress";
import { noDraftContribution } from "./lib/goal-recap-drafts";
import { useJournalClock } from "@/providers/journal-provider";
import styles from "./day-goals.module.css";

// Only expanded detail panels can open the secondary check-in dialog.
const SubjectGoalCheckIn = dynamic(() =>
  import("./day-goals").then((module) => module.SubjectGoalCheckIn),
);

/** Only this fragment needs a minute tick to refresh an elapsed label. */
function ElapsedSince({ takenAt }: { takenAt: string }) {
  const now = useJournalClock();
  const elapsed = now
    ? Math.floor((now.getTime() - Date.parse(takenAt)) / 60000)
    : null;
  if (elapsed === null || elapsed < 0) return null;
  return (
    <span>
      {elapsed >= 60 && (
        <>
          <b>{Math.floor(elapsed / 60)}</b>h{" "}
        </>
      )}
      <b>{elapsed % 60}</b>m ago
    </span>
  );
}

export const GoalCard = memo(function GoalCard({
  data,
  reading,
  day,
  entries,
  draft,
  onNavigate,
  directory,
}: {
  data: AppData;
  reading: DayGoalReading;
  day: string;
  entries: Intake[];
  draft: typeof noDraftContribution;
  onNavigate?: () => void;
  directory?: boolean;
}) {
  const { goal, amount, name, status } = reading;
  const unit = goalUnit(goal);
  const limit = goalLimit(goal);
  const format = (n: number) => formatDose(n) + " " + unitLabel(unit, n);
  const formattedAmount = (n: number) => (
    <>
      <b className={styles.number}>{formatDose(n)}</b>{" "}
      <small>{unitLabel(unit, n)}</small>
    </>
  );
  const subject = goal.category
    ? "/medications/categories/" + goal.category
    : reading.medication
      ? "/medications/" + encodeURIComponent(reading.medication.id)
      : null;
  const logged = amount ?? 0;
  const unchanged = Math.max(0, Number((logged - draft.replaced).toFixed(8)));
  const projected = Number((unchanged + draft.drafts).toFixed(8));
  const remaining = Math.max(0, Number((limit - projected).toFixed(8)));
  const timezone = data.settings.timezone;
  const latest = entries[0];
  const detailsId = useId();
  const [expanded, setExpanded] = useState(false);
  const summary = (
    <>
      <header className={styles.cardHead}>
        <div className={styles.identity}>
          <span className={styles.glyph} aria-hidden="true">
            {goal.category ? (
              <MedicationCategoryGlyph category={goal.category} size={15} />
            ) : (
              <MedicationGlyph
                icon={reading.medication?.icon}
                className={styles.medIcon}
              />
            )}
          </span>
          <h4 title={name}>
            {subject && !directory ? (
              <Link href={subject} onNavigate={onNavigate}>
                {compactText(name)}
              </Link>
            ) : (
              compactText(name)
            )}
          </h4>
          <span className={styles.goalUnit}>
            {unit === "intakes" ? "Count" : "Dose"}
          </span>
        </div>
        <GoalBadge status={status} />
      </header>
      {(directory || status !== "unlogged") && (
        <>
          <StatisticBar
            label={name + ", projected daily total"}
            maximum={limit}
            marker={projected > limit ? limit : undefined}
            segments={[
              {
                label: "Entries",
                value: unchanged,
                display: formattedAmount(unchanged),
                tone: "blue",
              },
              {
                label: "Drafts",
                value: draft.drafts,
                display: formattedAmount(draft.drafts),
                tone: "violet",
              },
              {
                label: "Left",
                value: remaining,
                display: formattedAmount(remaining),
                tone: "remaining",
              },
            ]}
          />
          <div className={styles.stats}>
            <span
              title="Logged / daily maximum"
              aria-label={format(logged) + " logged of " + format(limit)}
            >
              <b>{formatDose(logged)}</b>
              <span className={styles.slash}>/</span>
              <b>{formatDose(limit)}</b> {unitLabel(unit, limit)}
            </span>
            <span>
              <b>{entries.length}</b>{" "}
              {entries.length === 1 ? "entry" : "entries"}
            </span>
            {latest && (
              <span>
                Last{" "}
                <time dateTime={latest.takenAt}>
                  <b>{toLocalInput(latest.takenAt, timezone).slice(-5)}</b>
                </time>
              </span>
            )}
            {latest && <ElapsedSince takenAt={latest.takenAt} />}
          </div>
        </>
      )}
    </>
  );
  if (directory) {
    return (
      <Link
        className={styles.card}
        href={goalHref(reading.key)}
        aria-label={`Open ${name} ${unit === "mg" ? "dose" : "count"} goal`}
        data-status={status}
      >
        {summary}
        <span className={styles.openGoal}>
          Open goal <ArrowUpRight size={14} />
        </span>
      </Link>
    );
  }
  return (
    <article
      className={styles.card}
      data-status={status}
      data-scope={goal.category ? "class" : "medication"}
      data-goal-panel={reading.key}
    >
      {summary}
      <button
        type="button"
        className={styles.tool}
        aria-expanded={expanded}
        aria-controls={detailsId}
        aria-label={`${expanded ? "Hide" : "Show"} details for ${name} in ${unit}`}
        onClick={() => setExpanded(!expanded)}
      >
        <span className={styles.tabFace}>
          <ChevronDown aria-hidden="true" />
          {expanded ? "Hide details" : "Details"}
          <ChevronDown aria-hidden="true" />
        </span>
      </button>
      <div id={detailsId} hidden={!expanded} className={styles.details}>
        {expanded && (
          <>
            <div className={styles.plan}>
              <CalendarRange size={19} aria-hidden="true" />
              <div>
                <h5>{compactText(name)}</h5>
                <p>
                  From{" "}
                  <time dateTime={goal.startsOn}>
                    {shortGoalDate(goal.startsOn)}
                  </time>
                  {goal.endsOn && (
                    <>
                      {" "}
                      to{" "}
                      <time dateTime={goal.endsOn}>
                        {shortGoalDate(goal.endsOn)}
                      </time>
                    </>
                  )}
                </p>
              </div>
            </div>
            <dl className={styles.balance}>
              <div>
                <dt>Logged</dt>
                <dd>{formattedAmount(logged)}</dd>
              </div>
              <div>
                <dt>After drafts</dt>
                <dd>{formattedAmount(projected)}</dd>
              </div>
              <div>
                <dt>{projected > limit ? "Over goal" : "Left"}</dt>
                <dd>
                  {formattedAmount(
                    Math.abs(Number((limit - projected).toFixed(8))),
                  )}
                </dd>
              </div>
            </dl>
            {draft.replaced > 0 && (
              <p className={styles.note}>
                The preview replaces {format(draft.replaced)} from edited
                entries. Your logged total changes when you save.
              </p>
            )}
            {draft.incomplete > 0 && (
              <p className={styles.note}>
                {draft.incomplete} unfinished{" "}
                {draft.incomplete === 1 ? "draft is" : "drafts are"} waiting for
                a quantity.
              </p>
            )}
            {goal.note && (
              <blockquote>
                <NotebookPen size={14} aria-hidden="true" />
                <NoteReferences value={goal.note} day={goal.startsOn} />
              </blockquote>
            )}
            {goal.category && unit === "mg" && (
              <p className={styles.note}>
                Class totals add each medication’s recorded milligrams using its
                strength at the time.
              </p>
            )}
            <div className={styles.detailHead}>
              <h5>
                <ListChecks size={15} aria-hidden="true" />
                Logged entries
              </h5>
              <span>Newest first</span>
            </div>
            {entries.length ? (
              <ul className={styles.records}>
                {entries.slice(0, 4).map((entry) => (
                  <li key={entry.id}>
                    <Link
                      className={styles.record}
                      href={`/history/${day}?intake=${encodeURIComponent(entry.id)}`}
                      onNavigate={onNavigate}
                    >
                      <time dateTime={entry.takenAt}>
                        {toLocalInput(entry.takenAt, timezone).slice(-5)}
                      </time>
                      <span>{entry.medicationName}</span>
                      <strong>
                        {format(
                          unit === "intakes" ? entry.quantity : doseMg(entry),
                        )}
                      </strong>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.noEntries}>
                Your first matching log for this day will appear here.
              </p>
            )}
            <SubjectGoalCheckIn
              data={data}
              day={day}
              subject={seriesSubject(reading.key)}
              onNavigateAway={onNavigate}
            />
            <div className={styles.moreLinks}>
              <Link href={goalHref(reading.key, day)} onNavigate={onNavigate}>
                <ChartNoAxesCombined /> Goal history
              </Link>
              <Link href={`/history/${day}`} onNavigate={onNavigate}>
                {entries.length > 4
                  ? `All ${entries.length} entries`
                  : "Day log"}{" "}
                <ArrowUpRight />
              </Link>
            </div>
          </>
        )}
      </div>
    </article>
  );
});
