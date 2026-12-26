"use client";

import { Fragment, useMemo, useRef, useState, type RefObject } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock3,
  FlaskConical,
  FolderOpen,
  Layers,
  Library,
  LockKeyhole,
  Pill,
} from "lucide-react";
import { SelectionDialog } from "@/components/dialogs/selection-dialog";
import { InlineMedicationMark } from "../cards/medication-card-icon";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "../lib/medication-categories";
import { isMeteredMedicationType } from "../lib/medication-types";
import { groupLibrary } from "./medication-groups";
import { sortMedicationsByUsage } from "@/features/medications/lib/medication-usage";
import { intakeHistoryIndex } from "@/features/intakes/lib/intake-history-index";
import { isIntakeFormDraft } from "@/features/intakes/lib/intake-form-draft";
import { useActiveIntakeLocks } from "@/features/intakes/form/intake-active-locks";
import {
  activeSelectionLock,
  snapshotTimingIndex,
} from "@/features/timing-rules/calculation/selection-locks";
import { useJournalState } from "@/providers/journal-provider";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import {
  formatDose,
  toLocalInput,
  type AppData,
  type Intake,
  type Medication,
} from "@/lib/domain";
import styles from "./medication-picker.module.css";

type PickerProps = {
  medications: Medication[];
  value: string;
  open: boolean;
  onClose: () => void;
  onExited: () => void;
  trigger: RefObject<HTMLButtonElement | null>;
  onChoose: (id: string) => void;
};
const filters = ["All", "Locked", "With drafts"] as const;
const filterIcons = [Library, LockKeyhole, Layers];

export default function MedicationPicker(props: PickerProps) {
  const { data } = useJournalState();
  return data && <LibraryPicker {...props} data={data} />;
}
function LibraryPicker({
  medications,
  value,
  open,
  onClose,
  onExited,
  trigger,
  onChoose,
  data,
}: PickerProps & { data: AppData }) {
  const [ingredientsOnly, setIngredientsOnly] = useState(false);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const { store } = useJournalWorkspace();
  const drafts = useWorkspaceSnapshot(store, (s) => s.drafts);
  const draftCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const [key, record] of Object.entries(drafts)) {
      if (!key.startsWith("intake:") || !isIntakeFormDraft(record.value))
        continue;
      const id = record.value.medicationId;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [drafts]);
  const { now } = useActiveIntakeLocks(data);
  const index = snapshotTimingIndex(data);
  const ranked = useMemo(
    () => sortMedicationsByUsage(medications, data.intakes),
    [medications, data.intakes],
  );
  const usage = intakeHistoryIndex(data.intakes).counts;
  const locks = new Map(
    ranked.map((m) => [
      m.id,
      activeSelectionLock(index.forMedication(m.id, m.form), now),
    ]),
  );
  const counts = [
    ranked.length,
    ranked.filter((m) => locks.get(m.id)).length,
    ranked.filter((m) => draftCounts.has(m.id)).length,
  ];
  const visible = ranked.filter(
    (m) =>
      filter === "All" ||
      (filter === "Locked" ? locks.get(m.id) : draftCounts.has(m.id)),
  );
  const groups = groupLibrary(visible, ingredientsOnly);
  const latest = useMemo(() => {
    const ids = new Set(medications.map((m) => m.id));
    return data.intakes.reduce<Intake | undefined>(
      (last, intake) =>
        ids.has(intake.medicationId) &&
        (!last || Date.parse(intake.takenAt) > Date.parse(last.takenAt))
          ? intake
          : last,
      undefined,
    );
  }, [data.intakes, medications]);

  function renderCard(
    m: Medication,
    category?: string,
    groupedIngredient = false,
  ) {
    const lock = locks.get(m.id);
    const drafts = draftCounts.get(m.id) ?? 0;
    const prior = usage.get(m.id) ?? 0;
    const selected = value === m.id;
    const ingredient = m.activeIngredient?.trim() ?? "";
    const firstWord = ingredient.split(/\s+/)[0];
    const tags: string[] = getMedicationCategories(m)
      .map((id) => getMedicationCategory(id).label)
      .filter((label) => category !== label);
    if (!category && !tags.length) tags.push("Uncategorized");
    if (
      !groupedIngredient &&
      ingredient &&
      (firstWord !== ingredient || !category)
    )
      tags.push(ingredient);
    return (
      <button
        key={m.id}
        type="button"
        className={styles.choice}
        data-intake-medication-option={m.id}
        data-locked={lock ? "" : undefined}
        aria-pressed={selected}
        onClick={() => onChoose(m.id)}
        ref={(node) => {
          if (node) buttons.current.set(m.id, node);
          else buttons.current.delete(m.id);
        }}
      >
        <span className={styles.mark}>
          <InlineMedicationMark
            color={m.color}
            icon={m.icon}
            iconRotation={m.iconRotation}
          />
        </span>
        <span className={styles.body}>
          <strong className={styles.title}>
            {m.name}
            {firstWord && (
              <>
                <i aria-hidden>·</i>
                {firstWord}
              </>
            )}
            <i aria-hidden>·</i>
            <span className={styles.strength}>
              {formatDose(m.strengthMg)}mg
              {isMeteredMedicationType(m.form) && " / pump"}
            </span>
          </strong>
          <span className={styles.meta}>
            {drafts > 0 && (
              <span className={styles.draft}>
                <Layers />
                <b>{drafts}</b> {drafts === 1 ? "draft" : "drafts"}
              </span>
            )}
            <span>
              <Clock3 />
              <b>{prior}</b> prior {prior === 1 ? "intake" : "intakes"}
            </span>
          </span>
          {tags.length > 0 && (
            <span className={styles.tags}>{tags.join(" · ")}</span>
          )}
          {lock && (
            <span className={styles.lock}>
              <LockKeyhole /> Locked until{" "}
              <b>
                {toLocalInput(
                  new Date(lock.deadline),
                  data.settings.timezone,
                ).slice(11)}
              </b>
            </span>
          )}
        </span>
        <span className={styles.select} aria-hidden>
          {selected ? <Check /> : <ChevronRight />}
        </span>
      </button>
    );
  }

  return (
    <SelectionDialog
      {...{ open, onClose, onExited, trigger }}
      title="Choose medication"
      description="Browse by category and ingredient. Open a medication to use it for this intake, or filter the library to see active locks and saved drafts."
      descriptionClassName={styles.introduction}
      controls={
        <div
          className={styles.filters}
          role="group"
          aria-label="Filter medications"
        >
          {filters.map((name, i) => {
            const Icon = filterIcons[i];
            return (
              <Fragment key={name}>
                {i > 0 && <i aria-hidden>·</i>}
                <button
                  type="button"
                  aria-pressed={name === filter}
                  onClick={() => setFilter(name)}
                >
                  <Icon aria-hidden />
                  {name}
                  <b>{counts[i]}</b>
                </button>
              </Fragment>
            );
          })}
        </div>
      }
    >
      {groups.map(({ category, ingredients, singles }) => (
        <section
          key={category ?? "unfiled"}
          aria-label={category ?? "Medications"}
          className={styles.group}
          data-category={category || undefined}
        >
          {category && (
            <h3>
              <FolderOpen aria-hidden />
              {category}
            </h3>
          )}
          {ingredients.map(({ label, medications }) => (
            <section
              key={label}
              aria-label={label}
              className={styles.ingredients}
            >
              <h4>
                <FlaskConical aria-hidden />
                {label}
              </h4>
              {medications.map((m) => renderCard(m, category, true))}
            </section>
          ))}
          {singles.map((m) => renderCard(m, category))}
        </section>
      ))}
      {!visible.length && (
        <div className={styles.empty} role="status">
          <Pill aria-hidden />
          <strong>
            {filter === "All"
              ? "Your library is empty"
              : filter === "Locked"
                ? "No medications are locked"
                : "No medications with saved drafts"}
          </strong>
          {filter !== "All" && (
            <button type="button" onClick={() => setFilter("All")}>
              Show all medications
            </button>
          )}
        </div>
      )}
      {ranked.length > 0 && (
        <footer className={styles.footer}>
          <h3>
            <Library aria-hidden />
            Library shortcuts
          </h3>
          <div className={styles.actions}>
            <button
              type="button"
              aria-pressed={ingredientsOnly}
              onClick={() => setIngredientsOnly(!ingredientsOnly)}
            >
              <FlaskConical aria-hidden />
              <span>
                Group by ingredient
                <small>
                  {ingredientsOnly
                    ? "Across all categories"
                    : "Within each category"}
                </small>
              </span>
            </button>
            {latest && (
              <button
                type="button"
                onClick={() => {
                  setFilter("All");
                  requestAnimationFrame(() =>
                    buttons.current.get(latest.medicationId)?.focus(),
                  );
                }}
              >
                <ArrowUpRight aria-hidden />
                <span>
                  Find last logged
                  <small>
                    {
                      medications.find((m) => m.id === latest.medicationId)
                        ?.name
                    }
                  </small>
                </span>
              </button>
            )}
          </div>
        </footer>
      )}
    </SelectionDialog>
  );
}
