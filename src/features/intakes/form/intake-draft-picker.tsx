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
  ChevronDown,
  Layers,
  Plus,
  Shredder,
} from "lucide-react";
import { useJournalState } from "@/providers/journal-provider";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import { formatDose, toLocalInput } from "@/lib/domain";
import { SharedDraftStatus } from "@/providers/draft-sync-status";
import {
  sameDraftRevision,
  type WorkspaceSnapshot,
} from "@/lib/journal-drafts";
import {
  INTAKE_TIMING_KEY,
  isIntakeTimingPreference,
} from "../lib/intake-timing";
import { isIntakeFormDraft, newIntakeDrafts } from "../lib/intake-form-draft";
import styles from "./intake-draft-picker.module.css";

type DraftRow = { key: string; name: string; detail: string };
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
          <span>
            <strong>{row.name}</strong>
            <small>{row.detail}</small>
          </span>
          {current && <Check size={15} aria-hidden />}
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
      </div>
    </div>
  );
}

export function IntakeDraftPicker({
  day,
  reminderKey,
  initialSlot,
  children,
}: {
  day?: string;
  reminderKey?: string;
  initialSlot?: string;
  children: (key: string, controls: ReactNode, count: number) => ReactNode;
}) {
  const { store } = useJournalWorkspace();
  const { data, busy } = useJournalState();
  const drafts = useWorkspaceSnapshot(store, (s) => s.drafts);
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
    .map(({ key, value, updated }) => ({
      key,
      name:
        data?.medications.find((m) => m.id === value.medicationId)?.name ??
        "Unfinished intake",
      detail: [
        value.quantity && "× " + value.quantity,
        "Edited " +
          new Date(updated).toLocaleTimeString("en-GB", {
            timeZone: data?.settings.timezone,
            hour: "2-digit",
            minute: "2-digit",
          }),
      ]
        .filter(Boolean)
        .join(" · "),
    }));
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
    trigger.current?.focus();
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
        <Layers aria-hidden />
        <span className={styles.toggleText}>
          <strong>Saved drafts</strong>
          <small>
            {rows.find((row) => row.key === active)?.name ??
              "Start or resume an intake"}
          </small>
        </span>
        <b>{rows.length}</b>
        <ChevronDown aria-hidden />
      </button>
      {open && (
        <div id={panel} className={styles.panel}>
          <div className={styles.toolbar}>
            <SharedDraftStatus />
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
          {!rows.length && <p>Choose a medication to start a draft.</p>}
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
      {children(active, controls, rows.length)}
    </IntakeDraftResetContext.Provider>
  );
}

/** Edit drafts belong to saved entries. Selecting one opens its own editor. */
export function EditDraftPicker({ currentId }: { currentId: string }) {
  const { store, openDialog } = useJournalWorkspace();
  const { data } = useJournalState();
  const drafts = useWorkspaceSnapshot(store, (s) => s.drafts);
  const rows = (data?.intakes ?? [])
    .filter((entry) =>
      isIntakeFormDraft(drafts["intake:edit:" + entry.id]?.value),
    )
    .sort(
      (a, b) =>
        drafts["intake:edit:" + b.id].updatedAt -
        drafts["intake:edit:" + a.id].updatedAt,
    );
  return (
    <details className={styles.shelf}>
      <summary className={styles.toggle} data-draft-picker-trigger>
        <Layers aria-hidden />
        <span className={styles.toggleText}>
          <strong>Saved edits</strong>
          <small>
            {rows.length
              ? "Last edited " +
                toLocalInput(
                  new Date(drafts["intake:edit:" + rows[0].id].updatedAt),
                  data!.settings.timezone,
                ).slice(11)
              : "No unfinished changes"}
          </small>
        </span>
        <b>{rows.length}</b>
        <ChevronDown aria-hidden />
      </summary>
      <div className={styles.panel}>
        {rows.length > 0 && (
          <div className={styles.toolbar}>
            <SharedDraftStatus />
          </div>
        )}
        {rows.length ? (
          rows.map((entry) => {
            const saved = drafts["intake:edit:" + entry.id];
            const draft = isIntakeFormDraft(saved.value)
              ? saved.value
              : undefined;
            const name =
              data?.medications.find((m) => m.id === draft?.medicationId)
                ?.name ?? entry.medicationName;
            return (
              <button
                key={entry.id}
                className={styles.editItem}
                type="button"
                aria-current={entry.id === currentId || undefined}
                onClick={(event) => {
                  if (entry.id !== currentId)
                    openDialog({ kind: "intake-edit", id: entry.id });
                  else
                    event.currentTarget
                      .closest("details")
                      ?.removeAttribute("open");
                }}
              >
                <span className={styles.editCopy}>
                  <strong>{name}</strong>
                  <small>
                    {draft?.quantity || formatDose(entry.quantity)} {Number(draft?.quantity || entry.quantity) === 1 ? "unit" : "units"} ·
                    Edited{" "}
                    {toLocalInput(
                      new Date(saved.updatedAt),
                      data!.settings.timezone,
                    ).slice(11)}
                  </small>
                </span>
                <span>
                  {entry.id === currentId
                    ? "Current edit"
                    : new Date(entry.takenAt).toLocaleString("en-GB", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: data?.settings.timezone,
                      })}
                </span>
              </button>
            );
          })
        ) : (
          <p>Changes you make to an intake will appear here.</p>
        )}
      </div>
    </details>
  );
}
