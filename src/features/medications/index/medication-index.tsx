"use client";
import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  ListFilter,
  Pencil,
  Search,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDose, type Medication } from "@/lib/domain";
import { InlineMedicationMark } from "../cards/medication-card-icon";
import { MedicationCategoryIcon } from "../medication-category-icon";
import { getMedicationColor } from "../lib/medication-appearance";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "../lib/medication-categories";
import { getMedicationType } from "../lib/medication-types";
import {
  categoryIndex,
  categoryName,
  type CategoryKey,
  type IndexWeek,
} from "./index-readings";
import s from "./medication-index.module.css";

export function MedicationIndex({
  medications,
  counts,
  week,
  busy,
  onEdit,
  onInspect,
  controls = true,
}: {
  medications: Medication[];
  counts: ReadonlyMap<string, number>;
  week: IndexWeek;
  busy: boolean;
  onEdit: (medication: Medication, opener: HTMLButtonElement) => void;
  onInspect?: (medication: Medication, opener: HTMLButtonElement) => void;
  controls?: boolean;
}) {
  const [category, setCategory] = useState<CategoryKey | "all">("all"),
    [query, setQuery] = useState("");
  const { options, groups } = useMemo(
    () => categoryIndex(medications, counts, category, query),
    [medications, counts, category, query],
  );
  const choices = [
    { value: "all", label: "All categories" },
    ...options.map((id) => ({ value: id, label: categoryName(id) })),
  ];
  return (
    <section aria-label="Medication index" className={s.index}>
      {controls && (
        <div
          className={s.tools}
          data-filtered={category !== "all" || undefined}
        >
          <label className={s.search}>
            <Search aria-hidden size={16} />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              placeholder="Search"
              aria-label="Find a medication or ingredient"
            />
          </label>
          <Select
            items={choices}
            value={category}
            onValueChange={(v) =>
              setCategory((v ?? "all") as CategoryKey | "all")
            }
          >
            <SelectTrigger aria-label="Filter by medication category">
              <ListFilter aria-hidden />
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {choices.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {groups.length > 0 && (
        <p className={s.key}>
          <span className={s.keySample} aria-hidden />
          Lit marks show days logged this week. Sorted by all-time logs.
        </p>
      )}
      {groups.length === 0 && (
        <div className={s.noMatches} role="status">
          No medications match these filters.{" "}
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setQuery("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      {groups.map((g) => (
        <section className={s.group} key={g.id} aria-label={categoryName(g.id)}>
          <header className={s.groupHead}>
            <h3>
              {g.id === "unassigned" ? (
                <BookOpen size={19} aria-hidden />
              ) : (
                <MedicationCategoryIcon category={g.id} />
              )}
              {g.id === "unassigned" ? (
                categoryName(g.id)
              ) : (
                <Link href={"/medications/categories/" + g.id}>
                  {categoryName(g.id)} <ArrowUpRight size={12} aria-hidden />
                </Link>
              )}
            </h3>
            <span>
              {g.medications.length}{" "}
              {g.medications.length === 1 ? "medication" : "medications"}
            </span>
          </header>
          <ul className={s.slides}>
            {g.medications.map((med) => {
              const count = counts.get(med.id) ?? 0,
                type = getMedicationType(med.form),
                qty = med.defaultQuantity ?? 1;
              const secondary = getMedicationCategories(med)
                .filter((c) => c !== g.id)
                .map((c) => getMedicationCategory(c).shortLabel);
              const color = getMedicationColor(med.color).hex;
              const litDays = week.filter((d) => d.readings.has(med.id)).length;
              const strip = (
                <span className={s.film} aria-hidden="true">
                  {week.map((d) => (
                    <i
                      key={d.day}
                      data-lit={d.readings.has(med.id) || undefined}
                    />
                  ))}
                </span>
              );
              return (
                <li
                  key={med.id}
                  className={s.slide}
                  style={{ "--specimen": color } as CSSProperties}
                >
                  <button
                    type="button"
                    className={s.edit}
                    aria-haspopup="dialog"
                    disabled={busy}
                    data-medication-library-card={med.id}
                    data-medication-archived={med.archived || undefined}
                    aria-label={`Edit ${med.name}, ${formatDose(med.strengthMg)} mg per ${type.unit}`}
                    onClick={(e) => onEdit(med, e.currentTarget)}
                  >
                    <span className={s.well}>
                      <InlineMedicationMark
                        color={med.color}
                        icon={med.icon}
                        iconRotation={med.iconRotation}
                      />
                    </span>
                    <span className={s.identity}>
                      <strong>
                        {med.name} <Pencil size={10} aria-hidden />
                      </strong>
                      <span>
                        {formatDose(med.strengthMg)} mg <i>·</i> {type.label}
                      </span>
                      {med.activeIngredient && (
                        <small>{med.activeIngredient}</small>
                      )}
                    </span>
                    <span className={s.slideStat}>
                      <b>{count.toLocaleString("en")}</b>
                      <small>all-time {count === 1 ? "log" : "logs"}</small>
                    </span>
                  </button>
                  <div className={s.imprint}>
                    {onInspect ? (
                      <button
                        className={s.inspect}
                        type="button"
                        aria-label={`Inspect week for ${med.name}, ${formatDose(med.strengthMg)} mg, ${litDays} days logged`}
                        onClick={(event) => onInspect(med, event.currentTarget)}
                      >
                        {strip} Inspect week
                      </button>
                    ) : (
                      <span
                        role="img"
                        aria-label={
                          litDays + " of the last seven tracking days logged"
                        }
                      >
                        {strip}
                      </span>
                    )}
                    <span className={s.defaultQty}>
                      Default {formatDose(qty)}{" "}
                      {qty === 1 ? type.unit : type.units}
                    </span>
                    <Link
                      href={"/medications/" + encodeURIComponent(med.id)}
                      aria-label={"History for " + med.name}
                    >
                      History <ChevronRight size={13} aria-hidden />
                    </Link>
                  </div>
                  {secondary.length > 0 && (
                    <p className={s.also}>Also in {secondary.join(" · ")}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </section>
  );
}
