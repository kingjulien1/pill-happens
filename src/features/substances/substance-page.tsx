"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { FlaskConical } from "lucide-react";
import { useJournalClock, useJournalState } from "@/providers/journal-provider";
import { GoalCheckIn } from "@/features/goals/day-goals";
import { dayKey, type AppData } from "@/lib/domain";
import { substanceColors, type Substance } from "./library";
import { CollectionHeading, LibrarySummary } from "@/components/layout/library-summary";
import { LibraryCreateAction } from "@/components/buttons/library-create-action";

import styles from "./substances.module.css";

const Editor = dynamic(() =>
  import("./substance-editor").then((m) => m.SubstanceEditor),
);
const severityColors = {
  Information: "text-sky-300",
  Precaution: "text-teal-300",
  Warning: "text-amber-300",
  "Serious warning": "text-orange-300",
  Contraindication: "text-rose-300",
};

function LibraryGoals({ data }: { data: AppData }) {
  const now = useJournalClock();
  return now ? (
    <GoalCheckIn data={data} day={dayKey(now, data.settings.timezone)} />
  ) : null;
}

export function SubstanceLibrary() {
  const { data, error } = useJournalState();
  const [selected, setSelected] = useState<Substance | "new" | null>(null);
  if (!data)
    return <p role="status">{error || "Loading your substance library…"}</p>;
  const records = [...(data.activeSubstances ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const medications = new Map(data.medications.map((m) => [m.id, m]));
  const linked = new Set(records.flatMap((s) => s.medicationIds));
  const benched = data.medications.filter(
    (m) => linked.has(m.id) && m.archived,
  ).length;
  return (
    <div className={styles.page}>
      <LibrarySummary title="Ingredient library" value={`${records.length} substances`}
        detail={`${linked.size} linked medications`} detailValue={`${benched} benched`} />
      <LibraryGoals data={data} />
      <section aria-label="Active substances">
        <CollectionHeading title="Active substances" detail={`${records.filter(record => !record.medicationIds.length).length} unlinked`} />
        <div className={styles.list}>
          {records.map((record) => {
            const meds = record.medicationIds.flatMap(
              (id) => medications.get(id) ?? [],
            );
            return (
              <button
                id={"substance-" + record.id}
                key={record.id}
                type="button"
                onClick={() => setSelected(record)}
                className={styles.card}
                style={
                  {
                    "--pigment": substanceColors().get(record.color)?.hex,
                  } as CSSProperties
                }
              >
                <FlaskConical className={styles.mark} aria-hidden="true" />
                <span className={styles.identity}>
                  <strong>{record.name}</strong>
                  <span>{record.subcategory || "Uncategorized"}</span>
                </span>
                <span className={styles.count}>{meds.length} linked</span>
                <span className={styles.medNames}>
                  {meds
                    .map((m) => m.name + (m.archived ? " (bench)" : ""))
                    .join(" · ") || "No linked medications"}
                </span>
                {record.severity && (
                  <span
                    className={`${styles.flag} ${severityColors[record.severity]}`}
                  >
                    {record.severity}
                  </span>
                )}
              </button>
            );
          })}
          {!records.length && (
            <div className={styles.empty}>
              <FlaskConical aria-hidden="true" />
              <strong>Your substance library starts here</strong>
              <p>
                Add an ingredient by name. You can link several medications,
                including any on the bench.
              </p>
            </div>
          )}
        </div>
        {linked.size < medications.size && (
          <details className={styles.unlinked}>
            <summary>
              {medications.size - linked.size} awaiting an ingredient
            </summary>
            {data.medications
              .filter((m) => !linked.has(m.id))
              .map((m) => (
                <Link
                  key={m.id}
                  href={"/medications?medication=" + encodeURIComponent(m.id)}
                >
                  {m.name}
                  {m.archived ? " · benched" : ""}
                </Link>
              ))}
          </details>
        )}
      </section>
      <LibraryCreateAction label="Add Active Substance" note="One ingredient can link several medications." onClick={() => setSelected("new")} />
      {selected && (
        <Editor
          key={selected === "new" ? "new" : selected.id}
          record={selected === "new" ? undefined : selected}
          data={data}
          close={() => setSelected(null)}
        />
      )}
    </div>
  );
}
