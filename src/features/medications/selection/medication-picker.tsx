"use client";

import { useMemo, useRef, useState, type RefObject } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock3,
  LayoutGrid,
  ArrowDownWideNarrow,
  ListFilter,
  RotateCcw,
  Layers,
  Library,
  LockKeyhole,
  Pill,
} from "lucide-react";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  ChoiceMenuHeader,
  ChoiceOptionContent,
} from "@/components/ui/choice-menu";
import { Toggle } from "@/components/ui/toggle";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SelectionDialog } from "@/components/dialogs/selection-dialog";
import { InlineMedicationMark } from "../cards/medication-card-icon";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "../lib/medication-categories";
import { isMeteredMedicationType } from "../lib/medication-types";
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
import {
  categoryFilters,
  medicationOrders,
  orderMedicationList,
  type MedicationOrder,
} from "./medication-list";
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
const filters = ["Everything", "Locked", "Drafts"] as const;
const filterIcons = [LayoutGrid, LockKeyhole, Layers];

function PickerSelect<T extends string>({
  label,
  Icon,
  choices,
  value,
  onChange,
}: {
  label: string;
  Icon: typeof ListFilter;
  choices: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <Select
      items={choices}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <SelectTrigger
        aria-label={label}
        size="sm"
        className={styles.selectField}
      >
        <Icon aria-hidden />
        <span className={styles.fieldLabel}>
          <small>{label}</small>
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="start"
        data-choice-menu="library-filter"
        sideOffset={6}
        className={styles.menu}
      >
        <ChoiceMenuHeader title={label} count={choices.length} />
        {choices.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            label={item.label}
            data-choice-option
            data-current={item.value === value || undefined}
          >
            <ChoiceOptionContent
              icon={<Icon size={15} aria-hidden />}
              label={item.label}
              current={item.value === value}
            />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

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
  const [order, setOrder] = useState<MedicationOrder>("usage");
  const [category, setCategory] = useState("all");
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [filter, setFilter] = useState<(typeof filters)[number]>("Everything");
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
  const lastUse = useMemo(() => {
    const dates = new Map<string, number>();
    for (const intake of data.intakes) {
      const time = Date.parse(intake.takenAt);
      dates.set(
        intake.medicationId,
        Math.max(time, dates.get(intake.medicationId) ?? 0),
      );
    }
    return dates;
  }, [data.intakes]);
  const visible = ranked.filter(
    (m) =>
      filter === "Everything" ||
      (filter === "Locked" ? locks.get(m.id) : draftCounts.has(m.id)),
  );
  const categoryChoices = useMemo(() => {
    const choices = new Map(
      categoryFilters.map((item) => [item.value, item.label]),
    );
    for (const medication of ranked) {
      for (const id of getMedicationCategories(medication))
        if (!choices.has(id)) choices.set(id, getMedicationCategory(id).label);
    }
    return [
      { value: "all", label: "All categories" },
      ...Array.from(choices, ([value, label]) => ({ value, label })),
    ];
  }, [ranked]);
  const options = orderMedicationList(visible, order, lastUse, category);
  function resetView() {
    setOrder("usage");
    setFilter("Everything");
    setCategory("all");
  }
  const latest = useMemo(
    () =>
      medications.reduce<Medication | undefined>((last, medication) => {
        const date = lastUse.get(medication.id);
        return date !== undefined && (!last || date > lastUse.get(last.id)!)
          ? medication
          : last;
      }, undefined),
    [medications, lastUse],
  );

  function renderCard(m: Medication) {
    const lock = locks.get(m.id);
    const drafts = draftCounts.get(m.id) ?? 0;
    const prior = usage.get(m.id) ?? 0;
    const selected = value === m.id;
    const ingredient = m.activeIngredient?.trim() ?? "";
    const firstWord = ingredient.split(/\s+/)[0];
    const categories = getMedicationCategories(m)
      .map((id) => getMedicationCategory(id).shortLabel)
      .join(" · ");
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
        <span className={styles.badgeRail}>
          <span className={styles.categoryBadge} title={categories}>
            {categories || "Uncategorized"}
          </span>
          {ingredient && (
            <span className={styles.substanceBadge} title={ingredient}>
              {ingredient}
            </span>
          )}
          {lock && (
            <span className={styles.lock}>
              <LockKeyhole aria-label="Locked until" />
              {toLocalInput(
                new Date(lock.deadline),
                data.settings.timezone,
              ).slice(11)}
            </span>
          )}
        </span>
        <span className={styles.mark}>
          <InlineMedicationMark
            color={m.color}
            icon={m.icon}
            iconRotation={m.iconRotation}
          />
        </span>
        <span className={styles.body}>
          <strong className={styles.title}>
            <span className={styles.medName}>{m.name}</span>
            {firstWord && (
              <>
                <i aria-hidden>·</i>
                <span className={styles.ingredient}>{firstWord}</span>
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
      description="Choose a medication for this intake. Filter by locks or drafts, then narrow the list by category or sort it by name and usage."
      descriptionClassName={styles.introduction}
      controls={
        <div className={styles.controls}>
          <ToggleGroup<(typeof filters)[number]>
            className={styles.filters}
            aria-label="Filter medications"
            value={[filter]}
            onValueChange={([next]) => {
              if (next) setFilter(next);
            }}
          >
            {filters.map((name, i) => {
              const Icon = filterIcons[i];
              return (
                <Toggle key={name} value={name}>
                  <Icon aria-hidden />
                  {name}
                  <b>{counts[i]}</b>
                </Toggle>
              );
            })}
          </ToggleGroup>
          <div className={styles.sort}>
            <PickerSelect
              label="Sort by"
              Icon={ArrowDownWideNarrow}
              choices={medicationOrders}
              value={order}
              onChange={setOrder}
            />
            <PickerSelect
              label="Category"
              Icon={ListFilter}
              choices={categoryChoices}
              value={category}
              onChange={setCategory}
            />
          </div>
          <div className={styles.result}>
            <span role="status">
              {options.length} of {ranked.length} medications
            </span>
            <span>
              {options.filter((item) => locks.get(item.id)).length} locked
            </span>
          </div>
          {(category !== "all" ||
            order !== "usage" ||
            filter !== "Everything") && (
            <button type="button" className={styles.reset} onClick={resetView}>
              <RotateCcw aria-hidden /> Reset view
            </button>
          )}
        </div>
      }
    >
      <div className={styles.choices}>{options.map(renderCard)}</div>
      {!options.length && (
        <div className={styles.empty} role="status">
          <Pill aria-hidden />
          <strong>
            {ranked.length
              ? "No medications match these filters"
              : "Your library is empty"}
          </strong>
          {ranked.length > 0 && (
            <button type="button" onClick={resetView}>
              Show entire library
            </button>
          )}
        </div>
      )}
      {latest && (
        <>
          <hr className={styles.footerRule} />
          <footer className={styles.footer}>
            <h3>
              <Library aria-hidden />
              Library shortcuts
            </h3>
            <div className={styles.actions}>
              <button
                type="button"
                onClick={() => {
                  resetView();
                  requestAnimationFrame(() =>
                    buttons.current.get(latest.id)?.focus(),
                  );
                }}
              >
                <ArrowUpRight aria-hidden />
                <span>
                  Find last logged
                  <small>{latest.name}</small>
                </span>
              </button>
            </div>
          </footer>
        </>
      )}
    </SelectionDialog>
  );
}
