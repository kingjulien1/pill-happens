"use client";

import {
  createContext,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import {
  BrushCleaning,
  Check,
  ArrowUpRight,
  CloudCheck,
  Files,
  ChevronDown,
  NotebookPen,
  Layers,
  Plus,
  Shredder,
} from "lucide-react";
import { useJournalState } from "@/providers/journal-provider";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import {
  formatDose,
  toLocalInput,
  type Intake,
  type Medication,
} from "@/lib/domain";
import { SharedDraftStatus } from "@/providers/draft-sync-status";
import {
  sameDraftRevision,
  type WorkspaceSnapshot,
} from "@/lib/journal-drafts";
import {
  INTAKE_TIMING_KEY,
  isIntakeTimingPreference,
} from "../lib/intake-timing";
import {
  intakeDraftDisplayTime,
  isIntakeFormDraft,
  newIntakeDrafts,
  type IntakeFormDraft,
} from "../lib/intake-form-draft";
import { revision } from "@/lib/shared-drafts";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import { InlineMedicationMark } from "@/features/medications/cards/medication-card-icon";
import { INTAKE_ROUTES } from "../lib/intake-routes";
import { resolveIntakeQuantity } from "../lib/intake-quantity";
import { IntakeShelfFace, shelfTimestamp } from "./intake-shelf-face";
import styles from "./intake-draft-picker.module.css";

type DraftRow = {
  key: string;
  name: string;
  stamp: string;
  amount: string;
  note: string;
  synced: boolean;
  medication?: Medication;
  total?: string;
  fields: { label: string; value: string; previous?: string }[];
};

function describeDraft(
  key: string,
  value: IntakeFormDraft,
  updatedAt: number,
  medication: Medication | undefined,
  timezone: string,
  synced: boolean,
  original?: Intake,
  reminder = false,
): DraftRow {
  const prior =
    original?.medicationId === value.medicationId ? original : undefined;
  const { effectiveQuantity, validQuantity } = resolveIntakeQuantity(
    value.quantity,
    prior?.quantity,
    reminder ? (medication?.defaultQuantity ?? 1) : undefined,
    medication?.decimalPrecision,
  );
  const unit = getMedicationType(medication?.form ?? prior?.medicationForm);
  const amount =
    validQuantity && effectiveQuantity !== null
      ? formatDose(effectiveQuantity) +
        " " +
        (effectiveQuantity === 1 ? unit.unit : unit.units)
      : value.quantity
        ? "Review amount"
        : "Amount not set";
  const name =
    medication?.name ??
    prior?.medicationName ??
    (value.medicationId ? "Unavailable medication" : "Medication not selected");
  const route = INTAKE_ROUTES.find((r) => r.value === value.route)?.label;
  const now = Date.now();
  const stamp = shelfTimestamp(updatedAt, timezone, now);
  const strength = medication?.strengthMg ?? prior?.strengthMg;
  const mg =
    validQuantity && effectiveQuantity !== null && strength !== undefined
      ? effectiveQuantity * strength
      : undefined;
  const total =
    mg === undefined
      ? undefined
      : (mg > 0 && mg < 0.01 ? "<0.01" : formatDose(mg)) + " mg";
  const fields: DraftRow["fields"] = [];
  function field(label: string, value: string, originalValue?: string) {
    fields.push({
      label,
      value,
      previous: originalValue !== value ? originalValue : undefined,
    });
  }
  if (original && !prior) field("Medication", name, original.medicationName);
  const originalUnit = getMedicationType(
    original?.medicationForm ?? (prior && medication?.form),
  );
  field(
    "Amount",
    amount,
    original &&
      formatDose(original.quantity) +
        " " +
        (original.quantity === 1 ? originalUnit.unit : originalUnit.units),
  );
  if (strength !== undefined)
    field(
      "Strength per unit",
      formatDose(strength) + " mg",
      original && formatDose(original.strengthMg) + " mg",
    );
  const originalRoute =
    original &&
    (INTAKE_ROUTES.find((r) => r.value === (original.route ?? "unspecified"))
      ?.label ??
      "Not specified");
  field("Route", route ?? originalRoute ?? "Not specified", originalRoute);
  if (original || value.clockMode === "pinned") {
    const display = intakeDraftDisplayTime(value, timezone);
    field(
      "Intake time",
      display.replace("T", " ") || "Time not set",
      original && toLocalInput(original.takenAt, timezone).replace("T", " "),
    );
  } else if (value.clockMode === "automatic") {
    field("Intake time", "Follows the clock");
  }
  const changes = fields.filter((f) => f.previous !== undefined).length;
  const note = original
    ? changes
      ? changes + (changes === 1 ? " field changed" : " fields changed")
      : "Logged " + shelfTimestamp(Date.parse(original.takenAt), timezone, now)
    : reminder
      ? "From reminder"
      : "";
  return { key, name, stamp, amount, total, note, synced, medication, fields };
}

function SyncedCount({ count }: { count: number }) {
  return (
    <span className={styles.synced}>
      <CloudCheck aria-hidden />
      {count} saved and synced
    </span>
  );
}

function DraftDetails({ row }: { row: DraftRow }) {
  return (
    <details className={styles.entryDetails}>
      <summary>
        <ChevronDown aria-hidden />
        {row.fields.some((field) => field.previous !== undefined)
          ? "Compare with saved intake"
          : "Draft details"}
      </summary>
      <dl>
        {!row.fields.some((field) => field.label === "Medication") && (
          <div>
            <dt>Medication</dt>
            <dd>{row.name}</dd>
          </div>
        )}
        {row.note && (
          <div>
            <dt>Draft</dt>
            <dd>{row.note}</dd>
          </div>
        )}
        {row.fields.map((field) => (
          <div key={field.label}>
            <dt>{field.label}</dt>
            <dd>
              {field.previous !== undefined && (
                <>
                  <del>{field.previous}</del>{" "}
                  <span aria-label="changed to">→</span>{" "}
                </>
              )}
              {field.value}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function DraftContents({ row, current }: { row: DraftRow; current: boolean }) {
  return (
    <>
      <span className={styles.rowCopy}>
        <span className={styles.identity}>
          {row.medication && (
            <InlineMedicationMark
              color={row.medication.color}
              icon={row.medication.icon}
              iconRotation={row.medication.iconRotation}
            />
          )}
          <strong>{row.name}</strong>
          {row.total && <b className={styles.dose}>{row.total}</b>}
        </span>
        <small className={styles.savedAt}>
          <span>{row.amount}</span>
          <span aria-hidden>·</span>
          <span>Edited {row.stamp}</span>
          {row.synced && (
            <span>
              <CloudCheck aria-hidden /> Synced
            </span>
          )}
        </small>
      </span>
      <span className={styles.rowAction} data-current={current || undefined}>
        {current ? <Check aria-hidden /> : <ArrowUpRight aria-hidden />}
        {current ? "Editing" : "Resume"}
      </span>
    </>
  );
}
type DraftRecord = WorkspaceSnapshot["drafts"][string];
export const IntakeDraftResetContext = createContext<RefObject<
  (() => void) | null
> | null>(null);

function DraftItem({
  row,
  current,
  busy,
  onSelect,
  onDelete,
}: {
  row: DraftRow;
  current: boolean;
  busy: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const consumed = useRef(false);
  const [offset, setOffset] = useState(0);
  return (
    <div className={styles.swipe}>
      <Shredder className={styles.reveal} aria-hidden />
      <div
        className={styles.item}
        data-selected={current}
        style={{
          transform: offset ? "translateX(" + offset + "px)" : undefined,
        }}
        onPointerDown={(e) => {
          consumed.current = false;
          if (!busy && e.button === 0 && e.isPrimary)
            start.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!start.current) return;
          const dx = e.clientX - start.current.x;
          if (
            !consumed.current &&
            Math.abs(e.clientY - start.current.y) > Math.max(8, Math.abs(dx))
          ) {
            start.current = null;
            return;
          }
          if (dx < -8 && !consumed.current) {
            consumed.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          if (consumed.current) setOffset(Math.max(-72, Math.min(0, dx)));
        }}
        onPointerUp={(e) => {
          if (
            start.current &&
            consumed.current &&
            start.current.x - e.clientX >= 54
          )
            onDelete();
          start.current = null;
          setOffset(0);
        }}
        onPointerCancel={() => {
          start.current = null;
          setOffset(0);
        }}
        onPointerLeave={() => {
          if (!consumed.current) start.current = null;
        }}
        onClickCapture={(e) => {
          if (consumed.current) {
            e.stopPropagation();
            consumed.current = false;
          }
        }}
      >
        <button
          type="button"
          className={styles.resume}
          disabled={busy}
          aria-pressed={current}
          onClick={onSelect}
        >
          <DraftContents row={row} current={current} />
        </button>
        <button
          className={styles.icon}
          type="button"
          disabled={busy}
          title={"Delete draft for " + row.name}
          aria-label={"Delete draft for " + row.name}
          onClick={onDelete}
        >
          <Shredder />
        </button>
        <DraftDetails row={row} />
      </div>
    </div>
  );
}

export function IntakeDraftPicker({
  day,
  reminderKey,
  reminderMedication,
  initialSlot,
  children,
}: {
  day?: string;
  reminderKey?: string;
  reminderMedication?: Medication;
  initialSlot?: string;
  children: (
    key: string,
    controls: ReactNode,
    medicationId?: string,
  ) => ReactNode;
}) {
  const { store } = useJournalWorkspace();
  const { data, busy } = useJournalState();
  const drafts = useWorkspaceSnapshot(store, (s) => s.drafts);
  const bases = useWorkspaceSnapshot(store, (s) => s.draftBases);
  const clockValue = drafts[INTAKE_TIMING_KEY]?.value;
  const hasPin =
    isIntakeTimingPreference(clockValue) && clockValue.mode === "pinned";
  const base = "intake:new:" + (day ?? "today");
  const matches = newIntakeDrafts(drafts, day);
  const reminder = reminderKey && drafts[reminderKey];
  if (reminderKey && reminder && isIntakeFormDraft(reminder.value))
    matches.push({
      key: reminderKey,
      value: reminder.value,
      updated: reminder.updatedAt,
    });
  const rows = matches
    .sort((a, b) => b.updated - a.updated || a.key.localeCompare(b.key))
    .map(({ key, value, updated }) =>
      describeDraft(
        key,
        value,
        updated,
        data?.medications.find((m) => m.id === value.medicationId),
        data?.settings.timezone ?? "UTC",
        revision(drafts[key]) === bases[key],
        undefined,
        key === reminderKey,
      ),
    );
  const [blank] = useState(() => base + ":" + crypto.randomUUID());
  const [selected, setSelected] = useState<string | null>(
    initialSlot && drafts[base + ":" + initialSlot]
      ? base + ":" + initialSlot
      : (reminderKey ?? null),
  );
  const active = selected ?? rows[0]?.key ?? blank;
  if (!selected && rows.length) setSelected(active);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<{
    key: string;
    name: string;
    record: DraftRecord | undefined;
    clock?: DraftRecord;
    action: "reset" | "delete";
  } | null>(null);
  const [feedback, setFeedback] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const reset = useRef<(() => void) | null>(null);
  const panel = useId();
  function choose(key: string) {
    setSelected(key);
    setOpen(false);
    setPending(null);
    setFeedback("");
    requestAnimationFrame(() => {
      const field = trigger.current
        ?.closest("[data-dialog-surface]")
        ?.querySelector<HTMLButtonElement>("#intake-medication");
      if (field && !field.disabled) {
        field.focus({ preventScroll: true });
        field.scrollIntoView({ block: "nearest", behavior: "instant" });
      } else trigger.current?.focus();
    });
  }
  function confirm() {
    if (!pending || busy) return;
    store.synchronize();
    if (
      !sameDraftRevision(
        pending.record,
        store.getSnapshot().drafts[pending.key],
      ) ||
      (pending.action === "reset" &&
        !sameDraftRevision(
          pending.clock,
          store.getSnapshot().drafts[INTAKE_TIMING_KEY],
        ))
    ) {
      setFeedback("This draft changed. Review it before trying again.");
    } else if (pending.action === "reset") {
      reset.current?.();
      setFeedback("Draft reset.");
    } else {
      store.clearDraft(pending.key);
      if (pending.key === active)
        setSelected(
          rows.find((row) => row.key !== active)?.key ??
            reminderKey ??
            base + ":" + crypto.randomUUID(),
        );
      setFeedback("Draft deleted.");
    }
    setPending(null);
    trigger.current?.focus();
  }
  const current = rows.find((row) => row.key === active);
  const controls = (
    <section className={styles.shelf} aria-label="Intake drafts">
      <button
        ref={trigger}
        data-draft-picker-trigger
        className={styles.toggle}
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => {
          setOpen(!open);
          setPending(null);
          setFeedback("");
        }}
      >
        <IntakeShelfFace
          Icon={Files}
          label="Saved Drafts"
          countLabel={rows.length + " saved"}
          subject={
            current?.name ??
            (active === reminderKey ? reminderMedication?.name : undefined) ??
            "New intake"
          }
          detail={
            <SyncedCount count={rows.filter((row) => row.synced).length} />
          }
        />
      </button>
      {open && (
        <div id={panel} className={styles.panel}>
          {(rows.length > 0 || hasPin) && (
            <div className={styles.toolbar}>
              {rows.length > 0 && <SharedDraftStatus />}
              <button
                type="button"
                disabled={busy || !drafts[active]}
                onClick={() => choose(base + ":" + crypto.randomUUID())}
              >
                <Plus /> New draft
              </button>
              <button
                type="button"
                className={styles.icon}
                disabled={busy || (!drafts[active] && !hasPin)}
                title="Reset current draft"
                aria-label="Reset current draft"
                onClick={() =>
                  setPending({
                    key: active,
                    name:
                      rows.find((row) => row.key === active)?.name ??
                      "Current intake",
                    record: drafts[active],
                    clock: drafts[INTAKE_TIMING_KEY],
                    action: "reset",
                  })
                }
              >
                <BrushCleaning />
              </button>
            </div>
          )}
          {rows.map((row) => (
            <DraftItem
              key={row.key}
              row={row}
              current={row.key === active}
              busy={busy}
              onSelect={() => choose(row.key)}
              onDelete={() =>
                setPending({
                  key: row.key,
                  name: row.name,
                  record: drafts[row.key],
                  action: "delete",
                })
              }
            />
          ))}
          {!rows.length && (
            <div className={styles.empty}>
              <NotebookPen aria-hidden />
              <span>Your unfinished intake saves here as you go.</span>
              {data?.medications.some((m) => !m.archived) && (
                <button
                  type="button"
                  className={styles.emptyAction}
                  onClick={(event) => {
                    const input = event.currentTarget
                      .closest("[data-dialog-surface]")
                      ?.querySelector<HTMLButtonElement>("#intake-medication");
                    if (input && !input.disabled) {
                      setOpen(false);
                      input.click();
                    }
                  }}
                >
                  Choose medication <ArrowUpRight aria-hidden />
                </button>
              )}
            </div>
          )}
          {pending && (
            <div
              className={styles.confirm}
              role="group"
              aria-label="Confirm draft action"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  e.stopPropagation();
                  setPending(null);
                  trigger.current?.focus();
                }
              }}
            >
              <strong>
                {pending.action === "delete" ? "Delete" : "Reset"} the draft for{" "}
                {pending.name}?
              </strong>
              <small>
                {pending.action === "reset"
                  ? "Clear the form and release its pinned time."
                  : "Remove this unfinished intake from your saved drafts."}
              </small>
              <div>
                <button
                  autoFocus
                  type="button"
                  onClick={() => {
                    setPending(null);
                    trigger.current?.focus();
                  }}
                >
                  Keep draft
                </button>
                <button type="button" disabled={busy} onClick={confirm}>
                  {pending.action === "delete" ? "Delete draft" : "Reset draft"}
                </button>
              </div>
            </div>
          )}
          {feedback && <p role="status">{feedback}</p>}
        </div>
      )}
    </section>
  );
  return (
    <IntakeDraftResetContext.Provider value={reset}>
      {children(
        active,
        controls,
        current?.medication?.id ??
          (active === reminderKey ? reminderMedication?.id : undefined),
      )}
    </IntakeDraftResetContext.Provider>
  );
}

/** Edit drafts belong to saved entries. Selecting one opens its own editor. */
export function EditDraftPicker({ intake }: { intake: Intake }) {
  const { store, openDialog } = useJournalWorkspace();
  const { data, busy } = useJournalState();
  const bases = useWorkspaceSnapshot(store, (s) => s.draftBases);
  const drafts = useWorkspaceSnapshot(store, (s) => s.drafts);
  const rows = (data?.intakes ?? [])
    .flatMap((entry) => {
      const key = "intake:edit:" + entry.id;
      const saved = drafts[key];
      if (!saved || !isIntakeFormDraft(saved.value)) return [];
      const value = saved.value;
      const medication = data?.medications.find(
        (m) => m.id === value.medicationId,
      );
      return [
        {
          entry,
          updated: saved.updatedAt,
          row: describeDraft(
            key,
            saved.value,
            saved.updatedAt,
            medication,
            data!.settings.timezone,
            revision(saved) === bases[key],
            entry,
          ),
        },
      ];
    })
    .sort((a, b) => b.updated - a.updated);
  const currentId = intake.id;
  const featured = rows.find(({ entry }) => entry.id === currentId);
  return (
    <details className={styles.shelf}>
      <summary className={styles.toggle} data-draft-picker-trigger>
        <IntakeShelfFace
          Icon={Layers}
          label="Saved Drafts"
          countLabel={rows.length + " saved"}
          subject={featured?.row.name ?? intake.medicationName}
          detail={
            <SyncedCount count={rows.filter(({ row }) => row.synced).length} />
          }
        />
      </summary>
      <div className={styles.panel}>
        {rows.length ? (
          <>
            <div className={styles.toolbar}>
              <SharedDraftStatus />
            </div>
            {rows.map(({ entry, row }) => (
              <div
                key={entry.id}
                className={styles.editItem}
                data-selected={entry.id === currentId}
              >
                <button
                  className={styles.resume}
                  type="button"
                  disabled={busy}
                  aria-current={entry.id === currentId || undefined}
                  onClick={(event) => {
                    if (entry.id !== currentId)
                      openDialog({ kind: "intake-edit", id: entry.id });
                    else {
                      const shelf = event.currentTarget.closest("details");
                      if (shelf) {
                        shelf.open = false;
                        shelf.querySelector("summary")?.focus();
                      }
                    }
                  }}
                >
                  <DraftContents row={row} current={entry.id === currentId} />
                </button>
                <DraftDetails row={row} />
              </div>
            ))}
          </>
        ) : (
          <p className={styles.empty}>
            <NotebookPen aria-hidden />
            Edits to a logged intake appear here until you save them.
          </p>
        )}
      </div>
    </details>
  );
}
