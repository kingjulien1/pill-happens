"use client";
import { useMemo, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowDown,
  ArrowDownWideNarrow,
  ArrowUpRight,
  Clock3,
  ListFilter,
} from "lucide-react";
import { formatDose, type Medication } from "@/lib/domain";
import { MedicationIndicatorMark } from "../medication-indicator-mark";
import pigment from "../medication-indicator-mark.module.css";
import { PickerSelect } from "../selection/picker-select";
import picker from "../selection/medication-picker.module.css";
import {
  medicationOrders,
  type MedicationOrder,
} from "../selection/medication-list";
import {
  categoryIndex,
  categoryName,
  type CategoryKey,
} from "./index-readings";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "../lib/medication-categories";
import s from "./medication-index.module.css";

type EditMedication = (
  medication: Medication,
  opener: HTMLButtonElement,
) => void;

function CategoryMark({
  category,
  size,
}: {
  category: CategoryKey;
  size: number;
}) {
  return (
    <MedicationIndicatorMark
      kind={category === "unassigned" ? "pills" : category}
      size={size}
      aria-hidden
    />
  );
}

/** Touch can explore the package sideways, or scroll down the page. Only an
 * intentional horizontal drag consumes the tap that normally opens the editor. */
function MedicationCarton({
  med,
  category,
  loggedAt,
  date,
  count,
  busy,
  onEdit,
}: {
  med: Medication;
  category: CategoryKey;
  loggedAt?: number;
  date: Intl.DateTimeFormat;
  count: number;
  busy: boolean;
  onEdit: EditMedication;
}) {
  const last = loggedAt === undefined ? undefined : date.format(loggedAt);
  const panel = useRef<HTMLLIElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    turn: boolean;
    pointer: number;
  } | null>(null);
  const consumed = useRef(false);
  function move(e: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || e.pointerId !== start.pointer) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (!start.turn && Math.abs(dy) > 7 && Math.abs(dy) > Math.abs(dx)) {
      drag.current = null;
      return;
    }
    if (!start.turn && Math.abs(dx) < (e.pointerType === "touch" ? 14 : 7))
      return;
    start.turn = true;
    consumed.current = true;
    if (!e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.setPointerCapture(e.pointerId);
    panel.current?.style.setProperty(
      "--turn",
      Math.max(-12, Math.min(16, dx / 5)) + "deg",
    );
    panel.current?.style.setProperty(
      "--lift",
      Math.max(-3, Math.min(3, -dy / 12)) + "deg",
    );
  }
  function release() {
    drag.current = null;
    panel.current?.style.removeProperty("--turn");
    panel.current?.style.removeProperty("--lift");
  }
  const also = getMedicationCategories(med)
    .filter((item) => item !== category)
    .map((item) => getMedicationCategory(item).shortLabel);
  return (
    <li className={s.carton} ref={panel}>
      <div className={s.package}>
        <i className={s.flap} aria-hidden />
        <i className={s.end} aria-hidden />
        <button
          type="button"
          className={s.edit}
          disabled={busy}
          aria-haspopup="dialog"
          data-medication-library-card={med.id}
          data-medication-archived={med.archived || undefined}
          aria-label={`Edit ${med.name}, ${formatDose(med.strengthMg)} milligrams`}
          onPointerDown={(e) => {
            consumed.current = false;
            if (
              !e.isPrimary ||
              e.button !== 0 ||
              window.matchMedia("(prefers-reduced-motion: reduce)").matches
            )
              return;
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              turn: false,
              pointer: e.pointerId,
            };
          }}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          onPointerLeave={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) release();
          }}
          onClick={(e) => {
            if (e.detail && consumed.current) {
              consumed.current = false;
              return;
            }
            onEdit(med, e.currentTarget);
          }}
        >
          <span className={s.lettering}>
            <span className={s.nameRow}>
              <CategoryMark category={category} size={19} />
              <strong>{med.name}</strong>
              <b>
                {formatDose(med.strengthMg)}
                <small> mg</small>
              </b>
            </span>
            <span className={s.subrow}>
              <span className={s.ingredient}>
                {[
                  med.activeIngredient,
                  also.length ? "Also in " + also.join(", ") : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || categoryName(category)}
              </span>
              <small aria-hidden>Edit</small>
            </span>
          </span>
        </button>
        <div className={s.stamp}>
          <span title={last ? "Last logged " + last : undefined}>
            {med.archived && <Archive size={12} aria-label="Benched" />}
            {med.archived && "Benched · "}
            {last ? (
              <>
                <Clock3 size={11} aria-hidden />
                <time dateTime={new Date(loggedAt!).toISOString()}>{last}</time>
                {count > 0 && (
                  <small>
                    {count} {count === 1 ? "intake" : "intakes"}
                  </small>
                )}
              </>
            ) : (
              "No recorded intakes"
            )}
          </span>
          <Link
            href={"/medications/" + encodeURIComponent(med.id)}
            aria-label={"Open record for " + med.name}
          >
            View record
            <ArrowUpRight size={13} aria-hidden />
          </Link>
        </div>
      </div>
    </li>
  );
}

export function MedicationIndex({
  medications,
  counts,
  lastUse,
  timezone,
  busy,
  onEdit,
  controls = true,
}: {
  medications: Medication[];
  counts: ReadonlyMap<string, number>;
  lastUse: ReadonlyMap<string, number>;
  timezone: string;
  busy: boolean;
  onEdit: EditMedication;
  controls?: boolean;
}) {
  const [category, setCategory] = useState<CategoryKey | "all">("all");
  const [order, setOrder] = useState<MedicationOrder>("usage");
  const { options, groups } = useMemo(
    () => categoryIndex(medications, counts, lastUse, category, order),
    [medications, counts, lastUse, category, order],
  );
  const date = useMemo(
    () =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        day: "numeric",
        month: "short",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    [timezone],
  );
  const choices = [
    { value: "all" as const, label: "All categories" },
    ...options.map((id) => ({ value: id, label: categoryName(id) })),
  ];
  const visible = groups.reduce((sum, g) => sum + g.medications.length, 0);
  return (
    <section className={s.index} aria-label="Medication index">
      <header className={s.title}>
        <h2>Medication cabinet</h2>
        <p aria-live="polite">
          <b>{visible}</b> {visible === 1 ? "medication" : "medications"}
        </p>
      </header>
      {controls && (
        <>
          {groups.length > 1 && (
            <nav aria-label="Jump to a category" className={s.directory}>
              {groups.map((g) => (
                <a
                  key={g.id}
                  href={"#med-file-" + g.id}
                  data-file-category={g.id}
                  className={pigment.pigment}
                  onClick={(e) => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
                      return;
                    const target = document.getElementById("med-file-" + g.id);
                    if (!target) return;
                    e.preventDefault();
                    target.focus({ preventScroll: true });
                    target.scrollIntoView({ block: "start" });
                  }}
                >
                  <span className={s.tabCap} aria-hidden />
                  <span className={s.tabFold} aria-hidden />
                  <CategoryMark category={g.id} size={17} />
                  <span>
                    {g.id === "unassigned"
                      ? categoryName(g.id)
                      : getMedicationCategory(g.id).shortLabel}
                  </span>
                  <ArrowDown size={11} aria-hidden />
                </a>
              ))}
            </nav>
          )}
          <div className={`${picker.sort} ${s.controls}`}>
            <PickerSelect
              label="Category"
              Icon={ListFilter}
              choices={choices}
              value={category}
              onChange={setCategory}
            />
            <PickerSelect
              label="Sort by"
              Icon={ArrowDownWideNarrow}
              choices={medicationOrders}
              value={order}
              onChange={setOrder}
            />
          </div>
        </>
      )}
      {groups.map((g) => (
        <section
          key={g.id}
          aria-labelledby={"med-file-" + g.id}
          data-file-category={g.id}
          className={`${s.file} ${pigment.pigment}`}
        >
          <header className={s.divider}>
            <h3 id={"med-file-" + g.id} tabIndex={-1}>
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
          <ul className={s.packages}>
            {g.medications.map((med) => (
              <MedicationCarton
                key={med.id}
                med={med}
                category={g.id}
                count={counts.get(med.id) ?? 0}
                loggedAt={lastUse.get(med.id)}
                date={date}
                busy={busy}
                onEdit={onEdit}
              />
            ))}
          </ul>
        </section>
      ))}
      {!visible && (
        <p role="status">
          No medications in this category.{" "}
          <button type="button" onClick={() => setCategory("all")}>
            Show all medications
          </button>
        </p>
      )}
    </section>
  );
}
