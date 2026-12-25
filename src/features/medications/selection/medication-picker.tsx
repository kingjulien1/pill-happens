"use client";

import { useMemo, useState, type RefObject } from "react";
import {
  Check,
  ChevronRight,
  Droplets,
  FlaskConical,
  Layers,
  LockKeyhole,
  Pill,
  Pipette,
  Search,
  X,
} from "lucide-react";
import { SelectionDialog } from "@/components/dialogs/selection-dialog";
import {
  getMedicationType,
  isMeteredMedicationType,
} from "@/features/medications/lib/medication-types";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "@/features/medications/lib/medication-categories";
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
const icons = {
  tablet: Pill,
  capsule: Pill,
  drops: Droplets,
  pump: Pipette,
  "pump-bottle": Pipette,
  "gel-dispenser": Pipette,
  other: FlaskConical,
};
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
  const [query, setQuery] = useState("");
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
  const rows = ranked.map((m) => {
    const categories = getMedicationCategories(m).map(
      (id) => getMedicationCategory(id).label,
    );
    const type = getMedicationType(m.form).label;
    return {
      medication: m,
      type,
      lock: activeSelectionLock(index.forMedication(m.id, m.form), now),
      drafts: draftCounts.get(m.id) ?? 0,
      search: [
        m.name,
        m.activeIngredient,
        type,
        ...categories,
        String(m.strengthMg),
      ]
        .join(" ")
        .toLocaleLowerCase(),
    };
  });
  const counts = [
    rows.length,
    rows.filter((r) => r.lock).length,
    rows.filter((r) => r.drafts).length,
  ];
  const visible = rows.filter(
    (r) =>
      (filter === "All" || (filter === "Locked" ? r.lock : r.drafts)) &&
      query
        .trim()
        .toLocaleLowerCase()
        .split(/\s+/)
        .every((word) => r.search.includes(word)),
  );
  return (
    <SelectionDialog
      {...{ open, onClose, onExited, trigger }}
      title="Choose medication"
      description="Search your library by name, ingredient or strength."
      controls={
        <div className={styles.controls}>
          <label className={styles.search}>
            <Search aria-hidden />
            <input
              type="search"
              aria-label="Search medications"
              placeholder="Search medications"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                aria-label="Clear search"
                type="button"
                onClick={() => setQuery("")}
              >
                <X />
              </button>
            )}
          </label>
          <div
            className={styles.filters}
            role="group"
            aria-label="Filter medications"
          >
            {filters.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === filter}
                onClick={() => setFilter(name)}
              >
                {name} <b>{counts[i]}</b>
              </button>
            ))}
          </div>
        </div>
      }
    >
      {visible.map(({ medication: m, type, lock, drafts: count }) => {
        const Icon = icons[m.form] ?? Pill;
        return (
          <button
            type="button"
            key={m.id}
            className={styles.choice}
            data-intake-medication-option={m.id}
            aria-pressed={value === m.id}
            onClick={() => onChoose(m.id)}
          >
            <span className={styles.mark}>
              <Icon aria-hidden />
            </span>
            <span className={styles.body}>
              <strong>{m.name}</strong>
              <small>
                {[m.activeIngredient, type].filter(Boolean).join(" · ")}
              </small>
            </span>
            <span className={styles.strength}>
              {formatDose(m.strengthMg)}{" "}
              <small>mg{isMeteredMedicationType(m.form) && " / pump"}</small>
            </span>
            {value === m.id ? (
              <Check className={styles.arrow} aria-hidden />
            ) : (
              <ChevronRight className={styles.arrow} aria-hidden />
            )}
            <span className={styles.meta}>
              {lock && (
                <span className={styles.lock}>
                  <LockKeyhole />
                  Until{" "}
                  {toLocalInput(
                    new Date(lock.deadline),
                    data.settings.timezone,
                  ).slice(11)}
                </span>
              )}
              {count > 0 && (
                <span>
                  <Layers />
                  {count} {count === 1 ? "draft" : "drafts"}
                </span>
              )}
              <span>
                {usage.get(m.id) ?? 0} prior{" "}
                {usage.get(m.id) === 1 ? "intake" : "intakes"}
              </span>
            </span>
          </button>
        );
      })}
      {!visible.length && (
        <div className={styles.empty} role="status">
          <Search aria-hidden />
          <strong>
            {query
              ? "No matching medications"
              : filter === "Locked"
                ? "No medications are locked"
                : "No medications with saved drafts"}
          </strong>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("All");
            }}
          >
            Show all medications
          </button>
        </div>
      )}
    </SelectionDialog>
  );
}
