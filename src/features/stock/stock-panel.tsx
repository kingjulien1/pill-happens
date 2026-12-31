"use client";
import { useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Archive,
  ChevronRight,
  ChartNoAxesCombined,
  PackageOpen,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import { useJournal } from "@/providers/journal-provider";
import {
  dayKey,
  formatDose,
  type AppData,
  type Medication,
} from "@/lib/domain";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import {
  dailyUsageText,
  isStockWarning,
  runwayText,
  stockForecast,
  stockList,
  stockWarningTitle,
  type StockRecord,
} from "./stock";
import s from "./stock.module.css";

type Mode = "count" | "receive" | "settings";
export function StockPanel({
  med,
  onEditing,
  detailAnchor = false,
  initialCount = false,
}: {
  med: Medication;
  onEditing?: (editing: boolean) => void;
  detailAnchor?: boolean;
  initialCount?: boolean;
}) {
  const titleId = useId();
  const { data, now } = useJournal();
  const [mode, setMode] = useState<Mode | null>(initialCount ? "count" : null);
  const [notice, setNotice] = useState("");
  if (!data || !now) return null;
  const setAction = (next: Mode | null) => {
    setMode(next);
    onEditing?.(next !== null);
  };
  const tracked = stockList(data, now.getTime(), true).find(
    (row) => row.med.id === med.id,
  );
  const record = tracked?.record;
  const reading = tracked;
  const forecast =
    tracked?.forecast ??
    stockForecast(
      med,
      data.intakes,
      dayKey(now, data.settings.timezone),
      data.settings.timezone,
    );
  const unit = getMedicationType(med.form);
  return (
    <section
      id={detailAnchor ? "stock" : undefined}
      className={s.panel}
      aria-labelledby={titleId}
    >
      <div className={s.header}>
        <PackageOpen aria-hidden />
        <h2 id={titleId}>Medication stock</h2>
        {record?.priority === "high" && (
          <span className={s.priority}>High priority</span>
        )}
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
                      ? stockWarningTitle(reading) + "."
                      : "Count updated from saved intakes."}{" "}
              {record.warnings && med.archived
                ? "Warnings paused while benched."
                : record.warnings
                  ? "Warnings at " +
                    formatDose(record.threshold) +
                    " " +
                    unit.units +
                    " or fewer" +
                    (record.leadDays
                      ? " or within " +
                        record.leadDays +
                        " days of running out."
                      : ".")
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
                  Importance: record.priority ?? "standard",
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
        <div className={s.pace}>
          <div>
            <ChartNoAxesCombined aria-hidden size={16} />
            <strong>Recorded usage</strong>
            <b>{dailyUsageText(forecast.average, unit.units)}</b>
          </div>
          <p>
            {reading?.level === "recount"
              ? "Recount to update the forecast."
              : !record
                ? "Count what you have to estimate how long it will last."
                : forecast.daysLeft !== null
                  ? runwayText(forecast.daysLeft) + " at this pace."
                  : "An estimate needs three completed days and use logged on at least two of them."}
          </p>
          {forecast.observed > 0 && (
            <small>
              {forecast.loggedDays} days with logs · {forecast.observed}{" "}
              completed tracking {forecast.observed === 1 ? "day" : "days"}
            </small>
          )}
        </div>
        {!mode && (
          <div className={s.actions}>
            {record && reading?.level !== "recount" && (
              <Button
                variant="outline"
                type="button"
                onClick={() => setAction("receive")}
              >
                <Plus /> Add delivery
              </Button>
            )}
            <Button
              variant="outline"
              type="button"
              onClick={() => setAction("count")}
            >
              <Archive /> {record ? "Recount" : "Set up stock"}
            </Button>
            {record && (
              <Button
                variant="outline"
                type="button"
                onClick={() => setAction("settings")}
              >
                <SlidersHorizontal /> Settings
              </Button>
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
              setAction(null);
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
  const submitting = useRef(false);
  const fieldId = useId();
  const units = getMedicationType(med.form).units;
  async function save(action: object) {
    if (submitting.current) return;
    submitting.current = true;
    setError("");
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
    } finally {
      submitting.current = false;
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
      capacity: f.get("capacity") ? Number(f.get("capacity")) : null,
      priority: f.get("priority"),
      leadDays: Number(f.get("leadDays") ?? record?.leadDays ?? 0),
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
          <Label>
            {mode === "receive" ? "Received" : "On hand now"} ({units})
            <Input
              type="number"
              step="any"
              min={mode === "receive" ? "0.00000001" : "0"}
              max="100000000"
              name="quantity"
              required
            />
          </Label>
        )}
        {mode !== "receive" && (
          <>
            <Label>
              Crate capacity ({units}) · Optional
              <Input
                type="number"
                step="any"
                min="0.00000001"
                max="100000000"
                name="capacity"
                defaultValue={
                  record?.form === med.form ? (record.capacity ?? "") : ""
                }
                placeholder="Full crate quantity"
              />
            </Label>
            <div className={s.optionField}>
              <Label htmlFor={fieldId + "-priority"}>Stock importance</Label>
              <Select
                name="priority"
                defaultValue={record?.priority ?? "standard"}
                disabled={busy}
                items={[
                  { value: "high", label: "High priority" },
                  { value: "standard", label: "Standard priority" },
                  { value: "low", label: "Low priority" },
                ]}
              >
                <SelectTrigger id={fieldId + "-priority"}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {(["high", "standard", "low"] as const).map((value) => (
                    <SelectItem key={value} value={value}>
                      {value[0].toUpperCase() + value.slice(1)} priority
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className={s.check}>
              <Switch
                id={fieldId + "-warnings"}
                className={s.warningSwitch}
                checked={warnings}
                disabled={busy}
                onCheckedChange={setWarnings}
              />
              <Label htmlFor={fieldId + "-warnings"}>
                Warn me when stock is low
              </Label>
            </div>
            {warnings && (
              <div className={s.dates}>
                <Label>
                  Warn at or below ({units})
                  <Input
                    name="threshold"
                    type="number"
                    step="any"
                    min="0"
                    max="100000000"
                    defaultValue={record?.threshold ?? 0}
                    required
                  />
                </Label>
                <Label>
                  Refill lead (days)
                  <Input
                    type="number"
                    name="leadDays"
                    min="0"
                    max="365"
                    step="1"
                    defaultValue={record?.leadDays ?? 0}
                  />
                </Label>
                <small className={s.fullLine}>
                  Set lead time to 0 for quantity-only warnings.
                </small>
              </div>
            )}
            <details className={s.supply}>
              <summary>Refill, storage and notes</summary>
              <Label>
                Storage location
                <Input
                  name="location"
                  maxLength={120}
                  defaultValue={record?.location}
                  placeholder="e.g. Hall cabinet"
                />
              </Label>
              <div className={s.dates}>
                <Label>
                  Next refill
                  <Input
                    type="date"
                    name="refillOn"
                    defaultValue={record?.refillOn}
                  />
                </Label>
                <Label>
                  Expiry date
                  <Input
                    type="date"
                    name="expiresOn"
                    defaultValue={record?.expiresOn}
                  />
                </Label>
              </div>
              <Label>
                Supply note
                <Input
                  name="note"
                  maxLength={500}
                  defaultValue={record?.note}
                  placeholder="Pack size, pharmacy or collection details"
                />
              </Label>
            </details>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className={s.actions}>
          <Button variant="outline" type="submit">
            {mode === "receive"
              ? "Save delivery"
              : mode === "count"
                ? "Save count"
                : "Save settings"}
          </Button>
          <Button variant="outline" type="button" onClick={() => close("")}>
            Cancel
          </Button>
        </div>
        {mode === "settings" &&
          (confirm ? (
            <p>
              Remove this count and turn off warnings?{" "}
              <Button
                variant="outline"
                type="button"
                onClick={() => void save({ kind: "stop" })}
              >
                Confirm removal
              </Button>
            </p>
          ) : (
            <Button
              variant="outline"
              type="button"
              onClick={() => setConfirm(true)}
            >
              Stop tracking stock
            </Button>
          ))}
      </fieldset>
    </form>
  );
}

export function StockLibrary({ data, now }: { data: AppData; now: Date }) {
  const rows = data.stock?.length ? stockList(data, now.getTime()) : [];
  const low = rows.filter(isStockWarning).length;
  return (
    <Link href="/stock" className={s.libraryLink}>
      <PackageOpen aria-hidden size={20} />
      <b>Medication stock</b>
      <span>{low ? low + " to check" : rows.length + " tracked"}</span>
      <ChevronRight size={16} />
    </Link>
  );
}

export function MedicationStockSection({ med }: { med: Medication }) {
  const { data, now } = useJournal();
  const row =
    data &&
    now &&
    stockList(data, now.getTime(), true).find((item) => item.med.id === med.id);
  return (
    <details className={s.editorSection}>
      <summary>
        <PackageOpen size={19} aria-hidden />
        <strong>Medication stock</strong>
        <span>
          {row
            ? row.level === "recount"
              ? "Recount needed"
              : formatDose(Math.max(0, row.remaining)) + " on hand"
            : "Count & settings"}
        </span>
        <ChevronRight size={16} />
      </summary>
      <StockPanel med={med} />
    </details>
  );
}
