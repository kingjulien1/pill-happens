"use client";

import { useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowUpRight,
  BellRing,
  Boxes,
  ChevronRight,
  Flag,
  PackageCheck,
  PackageOpen,
  Plus,
  Search,
} from "lucide-react";
import { useJournal } from "@/providers/journal-provider";
import { formatDay, formatDose, type Medication } from "@/lib/domain";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import { InlineMedicationMark } from "@/features/medications/cards/medication-card-icon";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import {
  dailyUsageText,
  isStockWarning,
  runwayText,
  stockList,
  stockWarningTitle,
  type StockReading,
} from "./stock";
import { StockPanel } from "./stock-panel";
import s from "./stock-page.module.css";

const ranks = { high: 0, standard: 1, low: 2 };
const severity = { empty: 0, recount: 1, low: 2, ready: 3 };
function compareRows(a: StockReading, b: StockReading) {
  return (
    ranks[a.record.priority ?? "standard"] -
      ranks[b.record.priority ?? "standard"] ||
    (a.forecast.daysLeft ?? Infinity) - (b.forecast.daysLeft ?? Infinity) ||
    a.med.name.localeCompare(b.med.name)
  );
}

function amount(row: StockReading) {
  const count = Math.max(0, row.remaining);
  const type = getMedicationType(row.med.form);
  return formatDose(count) + " " + (count === 1 ? type.unit : type.units);
}

function ShelfRow({ row, onOpen }: { row: StockReading; onOpen: () => void }) {
  const id = useId();
  const { med, forecast, record } = row;
  const type = getMedicationType(med.form);
  const days = forecast.daysLeft;
  const runway =
    row.level === "recount"
      ? "Recount needed"
      : days === null && forecast.observed && forecast.average === 0
        ? "No recent usage"
        : runwayText(days);
  return (
    <li>
      <button
        className={s.shelfRow}
        onClick={onOpen}
        aria-labelledby={id}
        aria-describedby={id + "-balance " + id + "-forecast"}
      >
        <span className={s.identity} id={id}>
          <InlineMedicationMark
            color={med.color}
            icon={med.icon}
            iconRotation={med.iconRotation}
          />
          <span>
            <strong>{med.name}</strong>
            <small>
              {formatDose(med.strengthMg)} mg · {type.label}
              {med.archived && " · Benched"}
            </small>
          </span>
        </span>
        <span className={s.balance} id={id + "-balance"}>
          {row.level === "recount" ? "Check count" : amount(row)}
          <small>
            {row.level === "recount" ? "Review" : "on hand"}{" "}
            <ChevronRight size={12} />
          </small>
        </span>
        <span className={s.forecast} id={id + "-forecast"}>
          <span>
            <b>{runway}</b>
            <small>{dailyUsageText(forecast.average, type.units)}</small>
          </span>
          {days !== null && (
            <span className={s.ruler} aria-hidden="true">
              <i style={{ width: Math.min(100, (days / 28) * 100) + "%" }} />
            </span>
          )}
        </span>
        {(record.priority === "high" || record.refillOn || record.location) && (
          <span className={s.metadata}>
            {record.priority === "high" && (
              <span>
                <Flag size={12} /> High priority
              </span>
            )}
            {record.refillOn && (
              <span>
                <ArrowDownToLine size={12} /> Refill{" "}
                {formatDay(record.refillOn, {
                  weekday: undefined,
                  month: "short",
                })}
              </span>
            )}
            {record.location && <span>{record.location}</span>}
          </span>
        )}
      </button>
    </li>
  );
}

export function StockPage() {
  const { data, now, busy } = useJournal();
  const [dialog, setDialog] = useState(false);
  const [startWithCount, setStartWithCount] = useState(false);
  const [selected, setSelected] = useState("");
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [includeBenched, setIncludeBenched] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const stamps = data && now ? stockList(data, now.getTime(), true) : null;
  const medications = useMemo(
    () =>
      (data?.medications ?? [])
        .slice()
        .sort(
          (a, b) => a.name.localeCompare(b.name) || a.strengthMg - b.strengthMg,
        ),
    [data?.medications],
  );
  const rows = useMemo(
    () => (stamps ?? []).slice().sort(compareRows),
    [stamps],
  );
  if (!data || !now) return null;
  const visible = (med: Medication) => includeBenched || !med.archived;
  const matches = (med: Medication) =>
    (med.name + " " + (med.activeIngredient ?? ""))
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  const tracked = new Set(rows.map((r) => r.med.id));
  const warnings = rows
    .filter((r) => !r.med.archived && isStockWarning(r))
    .sort((a, b) => severity[a.level] - severity[b.level] || compareRows(a, b));
  const shelf = rows.filter((r) => visible(r.med) && matches(r.med));
  const untracked = medications.filter(
    (med) => visible(med) && !tracked.has(med.id) && matches(med),
  );
  const current = medications.find((med) => med.id === selected);
  const total = medications.filter(visible).length;
  function open(id = "", count = false) {
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setSelected(id);
    setEditing(count);
    setStartWithCount(count);
    setDialog(true);
  }
  return (
    <div className={s.page}>
      <header className={s.header}>
        <div>
          <h1>Medication stock</h1>
          <p>
            {rows.filter((r) => visible(r.med)).length} tracked <span>·</span>{" "}
            {total} in {includeBenched ? "library" : "rotation"}
          </p>
        </div>
        <Boxes aria-hidden="true" size={38} strokeWidth={1.35} />
      </header>
      {warnings.length > 0 && (
        <section className={s.warnings} aria-labelledby="stock-warnings">
          <h2 id="stock-warnings">
            <BellRing size={17} aria-hidden /> Stock warnings{" "}
            <span>{warnings.length}</span>
          </h2>
          <ul>
            {warnings.map((row) => (
              <li key={row.med.id}>
                <button onClick={() => open(row.med.id)}>
                  <span>
                    <strong>{row.med.name}</strong>
                    <small>
                      {formatDose(row.med.strengthMg)} mg ·{" "}
                      {stockWarningTitle(row)}
                    </small>
                  </span>
                  <span className={s.warningFigure}>
                    {row.level === "recount" ? "Check" : amount(row)}
                    <ChevronRight size={15} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className={s.toolbar}>
        <h2>Your shelf</h2>
        {medications.length > 0 && (
          <button className={s.primary} onClick={() => open()}>
            <Plus size={16} /> Update stock
          </button>
        )}
      </div>
      {medications.length > 0 && (
        <div className={s.filters}>
          <label>
            <Search size={16} />
            <input
              aria-label="Filter medications"
              placeholder="Find medication"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {medications.some((med) => med.archived) && (
            <label className={s.benched}>
              <input
                type="checkbox"
                checked={includeBenched}
                onChange={(e) => setIncludeBenched(e.target.checked)}
              />{" "}
              Include benched
            </label>
          )}
        </div>
      )}
      {shelf.length > 0 && (
        <>
          <ul className={s.list}>
            {shelf.map((row) => (
              <ShelfRow
                key={row.med.id}
                row={row}
                onOpen={() => open(row.med.id)}
              />
            ))}
          </ul>
          <p className={s.legend}>
            Each bar shows up to four weeks of estimated supply, based on saved
            intakes.
          </p>
        </>
      )}
      {!medications.length ? (
        <div className={s.empty}>
          <PackageOpen size={35} />
          <h3>Your shelf is empty</h3>
          <p>
            Add a medication to your library, then record how much you have.
          </p>
          <Link href="/medications">
            Open medications <ArrowUpRight size={16} />
          </Link>
        </div>
      ) : !shelf.length && !query && untracked.length > 0 ? (
        <div className={s.empty}>
          <PackageCheck size={30} />
          <h3>Start with a count</h3>
          <p>
            Choose a medication below and enter what’s on hand. Saved intakes
            and deliveries will update its balance.
          </p>
        </div>
      ) : !shelf.length && !untracked.length ? (
        <p className={s.empty}>
          {query
            ? "No medications match your search."
            : "No medications in rotation."}
        </p>
      ) : null}
      {untracked.length > 0 && (
        <section className={s.without}>
          <h2>
            Awaiting a count <span>{untracked.length}</span>
          </h2>
          <ul>
            {untracked.map((med) => (
              <li key={med.id}>
                <button onClick={() => open(med.id, true)}>
                  <InlineMedicationMark
                    color={med.color}
                    icon={med.icon}
                    iconRotation={med.iconRotation}
                  />
                  <span>
                    <strong>{med.name}</strong>
                    <small>
                      {formatDose(med.strengthMg)} mg ·{" "}
                      {getMedicationType(med.form).label}
                      {med.archived && " · Benched"}
                    </small>
                  </span>
                  <Plus size={17} aria-label="Set up stock" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ResponsiveModal
        open={dialog}
        onOpenChange={setDialog}
        title="Update stock"
        headerVariant="medication"
        headerIcon={<PackageOpen />}
        showFooterNavigation={false}
        interactionLocked={busy}
        initialFocus={
          startWithCount
            ? () =>
                document.querySelector<HTMLInputElement>(
                  '[role="dialog"] input[name="quantity"]',
                ) ?? true
            : undefined
        }
        returnFocus={() =>
          opener.current?.isConnected ? opener.current : false
        }
      >
        <div className={s.dialog}>
          <div className={s.selector}>
            <label htmlFor="stock-medication">Medication</label>
            <select
              id="stock-medication"
              value={selected}
              disabled={editing || busy}
              onChange={(e) => {
                setSelected(e.target.value);
                setStartWithCount(false);
              }}
            >
              <option value="">Choose a medication</option>
              {medications.map((med) => (
                <option key={med.id} value={med.id}>
                  {med.name} · {formatDose(med.strengthMg)} mg ·{" "}
                  {getMedicationType(med.form).label}
                  {med.archived && " · Benched"}
                </option>
              ))}
            </select>
          </div>
          {current && (
            <StockPanel
              key={current.id}
              med={current}
              onEditing={setEditing}
              initialCount={startWithCount}
            />
          )}
        </div>
      </ResponsiveModal>
    </div>
  );
}
