"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, Layers, Plus } from "lucide-react";
import { useJournalState } from "@/providers/journal-provider";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import { SharedDraftStatus } from "@/providers/draft-sync-status";
import { isIntakeFormDraft } from "../lib/intake-form-draft";
import { INTAKE_ROUTES } from "../lib/intake-routes";
import styles from "./intake-draft-picker.module.css";

/** Each new intake has its own form identity. Legacy single drafts remain selectable. */
export function IntakeDraftPicker({
  day,
  children,
}: {
  day?: string;
  children: (key: string) => ReactNode;
}) {
  const { store } = useJournalWorkspace();
  const { data, busy } = useJournalState();
  const drafts = useWorkspaceSnapshot(store, (s) => s.drafts);
  const base = `intake:new:${day ?? "today"}`;
  const rows = Object.entries(drafts)
    .flatMap(([key, record]) => {
      if (
        (key !== base && !key.startsWith(base + ":")) ||
        !isIntakeFormDraft(record.value)
      )
        return [];
      const value = record.value;
      const medication = data?.medications.find(
        (m) => m.id === value.medicationId,
      );
      return [
        {
          key,
          name: medication?.name ?? "Unfinished intake",
          updated: record.updatedAt,
          detail: [
            value.quantity && `× ${value.quantity}`,
            INTAKE_ROUTES.find((route) => route.value === value.route)?.label,
            value.clockMode === "pinned" && value.takenAt.slice(-5),
          ]
            .filter(Boolean)
            .join(" · "),
        },
      ];
    })
    .sort((a, b) => b.updated - a.updated || a.key.localeCompare(b.key));
  const [blank, setBlank] = useState(() => base + ":" + crypto.randomUUID());
  const [selected, setSelected] = useState<string | null>(null);
  const active = selected ?? rows[0]?.key ?? blank;
  // Resume once. A later update from another device must not switch the open form.
  if (!selected && rows.length) setSelected(active);
  const [open, setOpen] = useState(false);
  const panel = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  function choose(key: string) {
    setSelected(key);
    setOpen(false);
    trigger.current?.focus();
  }
  return (
    <>
      <section className={styles.shelf} aria-label="Intake drafts">
        <div className={styles.bar}>
          <button
            ref={trigger}
            type="button"
            className={styles.toggle}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panel}
          >
            <Layers size={17} aria-hidden /> Drafts <b>{rows.length}</b>
            <ChevronDown size={14} aria-hidden />
          </button>
          <button
            type="button"
            className={styles.add}
            disabled={busy || !drafts[active]}
            onClick={() => {
              const key = base + ":" + crypto.randomUUID();
              setBlank(key);
              choose(key);
            }}
          >
            <Plus size={15} aria-hidden /> New draft
          </button>
        </div>
        {open && (
          <div id={panel} className={styles.panel}>
            <div className={styles.caption}>
              <span>{day ?? "Today"}</span>
              <SharedDraftStatus />
            </div>
            {rows.length ? (
              rows.map((row) => (
                <button
                  type="button"
                  className={styles.row}
                  key={row.key}
                  aria-pressed={row.key === active}
                  disabled={busy}
                  onClick={() => choose(row.key)}
                >
                  <span>
                    <strong>{row.name}</strong>
                    <small>{row.detail || "Dose pending"}</small>
                  </span>
                  <time dateTime={new Date(row.updated).toISOString()}>
                    {new Date(row.updated).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                  {row.key === active && (
                    <Check size={15} aria-label="Selected" />
                  )}
                </button>
              ))
            ) : (
              <p>Choose a medication to start your first draft.</p>
            )}
          </div>
        )}
      </section>
      <div
        onFocusCapture={() => {
          if (!selected) setSelected(active);
        }}
        onChangeCapture={() => {
          if (!selected) setSelected(active);
        }}
      >
        {children(active)}
      </div>
    </>
  );
}
