"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Archive,
  ChevronRight,
  PackageOpen,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import { useJournal } from "@/providers/journal-provider";
import { formatDose, type AppData, type Medication } from "@/lib/domain";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import { stockList, stockState, type StockRecord } from "./stock";
import s from "./stock.module.css";

type Mode = "count" | "receive" | "settings";
export function StockPanel({ med }: { med: Medication }) {
  const { data, now } = useJournal();
  const [mode, setMode] = useState<Mode | null>(null);
  const [notice, setNotice] = useState("");
  if (!data || !now) return null;
  const record = data.stock?.find((item) => item.medicationId === med.id);
  const reading =
    record && stockState(record, med, data.intakes, now.getTime());
  const unit = getMedicationType(med.form);
  return (
    <section id="stock" className={s.panel} aria-labelledby="stock-heading">
      <div className={s.header}>
        <PackageOpen aria-hidden />
        <h2 id="stock-heading">Medication stock</h2>
      </div>
      <div className={s.face}>
        <div className={s.reading} data-level={reading?.level}>
          <strong>
            {reading && reading.level !== "recount"
              ? formatDose(Math.max(0, reading.remaining))
              : "—"}
          </strong>
          <span>
            {reading
              ? reading.level === "recount"
                ? "Recount needed"
                : (reading.remaining === 1 ? unit.unit : unit.units) +
                  " on hand"
              : "No count yet"}
          </span>
        </div>
        {record && reading ? (
          <>
            <p>
              {reading.level === "recount"
                ? "This preparation changed. Count the new stock to resume tracking."
                : reading.remaining < 0
                  ? formatDose(-reading.remaining) +
                    " more logged than counted. Check your deliveries or recount."
                  : reading.level === "empty"
                    ? "Out of stock."
                    : reading.level === "low" && record.warnings
                      ? "Low stock."
                      : "Count updated from saved intakes."}{" "}
              {record.warnings
                ? "Warnings at " +
                  formatDose(record.threshold) +
                  " " +
                  unit.units +
                  " or fewer."
                : "Warnings off."}
            </p>
            <details>
              <summary>Count details</summary>
              <dl>
                {Object.entries({
                  Counted:
                    formatDose(record.counted) +
                    " · " +
                    new Date(record.countedAt).toLocaleDateString(undefined, {
                      timeZone: data.settings.timezone,
                    }),
                  "Received since": formatDose(record.received),
                  "Logged since": formatDose(reading.logged),
                  "Latest delivery":
                    record.lastDelivery &&
                    formatDose(record.lastDelivery.quantity) +
                      " · " +
                      new Date(record.lastDelivery.at).toLocaleDateString(
                        undefined,
                        { timeZone: data.settings.timezone },
                      ),
                  "Stored at": record.location,
                  "Next refill": record.refillOn,
                  Expires: record.expiresOn,
                  Note: record.note,
                })
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
              </dl>
            </details>
          </>
        ) : (
          <p>
            Start with a physical count. New intake logs draw from it, including
            partial units.
          </p>
        )}
        {!mode && (
          <div className={s.actions}>
            {record && reading?.level !== "recount" && (
              <button onClick={() => setMode("receive")}>
                <Plus /> Add delivery
              </button>
            )}
            <button onClick={() => setMode("count")}>
              <Archive /> {record ? "Recount" : "Set up stock"}
            </button>
            {record && (
              <button onClick={() => setMode("settings")}>
                <SlidersHorizontal /> Settings
              </button>
            )}
          </div>
        )}
        {mode && (
          <StockForm
            key={med.id + mode}
            mode={mode}
            med={med}
            record={record}
            close={(message) => {
              setMode(null);
              setNotice(message);
            }}
          />
        )}
        <p role="status">{notice}</p>
      </div>
    </section>
  );
}

function StockForm({
  med,
  record,
  mode,
  close,
}: {
  med: Medication;
  record?: StockRecord;
  mode: Mode;
  close: (message: string) => void;
}) {
  const { mutate, busy, refresh } = useJournal();
  // Fence this edit against its opening revision, including refreshes while typing.
  const [opening] = useState({ form: med.form, strengthMg: med.strengthMg });
  const [previous] = useState(record?.revision ?? null);
  const [warnings, setWarnings] = useState(record?.warnings ?? false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const units = getMedicationType(med.form).units;
  async function save(action: object) {
    try {
      await mutate(
        "stock",
        {
          medicationId: med.id,
          previous,
          form: opening.form,
          strengthMg: opening.strengthMg,
          action,
        },
        "POST",
        false,
      );
      close("Stock updated.");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not save stock.",
      );
      await refresh();
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const quantity = Number(f.get("quantity"));
    if (mode === "receive") return void save({ kind: mode, quantity });
    void save({
      kind: mode,
      ...(mode === "count" && { quantity }),
      warnings,
      threshold: Number(f.get("threshold") ?? record?.threshold ?? 0),
      location: f.get("location"),
      refillOn: f.get("refillOn"),
      expiresOn: f.get("expiresOn"),
      note: f.get("note"),
    });
  }
  return (
    <form className={s.form} onSubmit={submit}>
      <fieldset disabled={busy}>
        <legend>
          {mode === "receive"
            ? "Add a delivery"
            : mode === "count"
              ? "Physical count"
              : "Stock settings"}
        </legend>
        {mode !== "settings" && (
          <label>
            {mode === "receive" ? "Received" : "On hand now"} ({units})
            <input
              autoFocus
              type="number"
              step="any"
              min={mode === "receive" ? "0.00000001" : "0"}
              max="100000000"
              name="quantity"
              required
            />
          </label>
        )}
        {mode !== "receive" && (
          <>
            <label className={s.check}>
              <input
                type="checkbox"
                checked={warnings}
                onChange={(e) => setWarnings(e.target.checked)}
              />{" "}
              Warn me when stock is low
            </label>
            {warnings && (
              <label>
                Warn at or below ({units})
                <input
                  name="threshold"
                  type="number"
                  step="any"
                  min="0"
                  max="100000000"
                  defaultValue={record?.threshold ?? ""}
                  required
                />
              </label>
            )}
            <label>
              Storage location
              <input
                name="location"
                maxLength={120}
                defaultValue={record?.location}
                placeholder="e.g. Hall cabinet"
              />
            </label>
            <div className={s.dates}>
              <label>
                Next refill
                <input
                  type="date"
                  name="refillOn"
                  defaultValue={record?.refillOn}
                />
              </label>
              <label>
                Expiry date
                <input
                  type="date"
                  name="expiresOn"
                  defaultValue={record?.expiresOn}
                />
              </label>
            </div>
            <label>
              Supply note
              <input
                name="note"
                maxLength={500}
                defaultValue={record?.note}
                placeholder="Pack size, pharmacy or collection details"
              />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className={s.actions}>
          <button type="submit">
            {mode === "receive"
              ? "Save delivery"
              : mode === "count"
                ? "Save count"
                : "Save settings"}
          </button>
          <button type="button" onClick={() => close("")}>
            Cancel
          </button>
        </div>
        {mode === "settings" &&
          (confirm ? (
            <p>
              Remove this count and turn off warnings?{" "}
              <button type="button" onClick={() => void save({ kind: "stop" })}>
                Confirm removal
              </button>
            </p>
          ) : (
            <button type="button" onClick={() => setConfirm(true)}>
              Stop tracking stock
            </button>
          ))}
      </fieldset>
    </form>
  );
}

export function StockLibrary({ data, now }: { data: AppData; now: Date }) {
  const rows = data.stock?.length ? stockList(data, now.getTime()) : [];
  const levels = new Map(rows.map((row) => [row.med.id, row]));
  const needsAttention = (id: string) => {
    const row = levels.get(id);
    return !!row?.record.warnings && row.level !== "ready";
  };
  const meds = data.medications
    .filter((m) => !m.archived)
    .sort(
      (a, b) => Number(needsAttention(b.id)) - Number(needsAttention(a.id)),
    );

  if (!meds.length) return null;
  const low = rows.filter(
    (r) => r.record.warnings && r.level !== "ready",
  ).length;
  return (
    <details className={s.library}>
      <summary>
        <PackageOpen aria-hidden />
        <b>Stock cupboard</b>
        <span>{low ? low + " to check" : rows.length + " tracked"}</span>
      </summary>
      <div>
        {meds.map((m) => {
          const row = levels.get(m.id);
          return (
            <Link
              key={m.id}
              href={"/medications/" + encodeURIComponent(m.id) + "#stock"}
            >
              <b>{m.name}</b>
              <span>
                {row
                  ? row.level === "recount"
                    ? "Recount needed"
                    : (row.record.warnings && row.level === "low"
                        ? "Low stock · "
                        : row.record.warnings && row.level === "empty"
                          ? "Out of stock · "
                          : "") +
                      formatDose(Math.max(0, row.remaining)) +
                      " " +
                      getMedicationType(m.form).units
                  : "Set up stock"}
              </span>
              <ChevronRight size={14} />
            </Link>
          );
        })}
      </div>
    </details>
  );
}
