"use client";
import { useRef, useState, type FormEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useJournalState } from "@/providers/journal-provider";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { formatDay, toLocalInput } from "@/lib/domain";
import { observations, type EventFields, type JournalEvent } from "./event";
import { eventOption, eventKindFor } from "./event-catalog";
import { EventMark, eventTone } from "./event-mark";
import { eventTrackingDay } from "@/features/journal/lib/notebook";
import { EventPicker } from "./event-picker";
import s from "./events.module.css";

export const detailFields = [
  [
    "context",
    "What was happening?",
    "Place, activity, who was there, or a possible trigger",
  ],
  [
    "impact",
    "What did it interrupt?",
    "For example, sleep, work, a conversation, or a plan",
  ],
  [
    "support",
    "What helped?",
    "Something you tried, someone you contacted, or what changed",
  ],
  [
    "followUp",
    "What would you like to remember?",
    "A pattern to watch for or something to revisit",
  ],
] as const;

export type Selection = {
  id: string;
  fields: EventFields;
  original?: JournalEvent;
};

export function EventEditor({
  selection,
  timezone,
  close,
  saved,
}: {
  selection: Selection;
  timezone: string;
  close: () => void;
  saved: (message: string) => void;
}) {
  const { data, mutate, busy } = useJournalState();
  const focusNote = useRef(false);
  const touched = useRef({day:false, time:false});
  const [fields, setFields] = useState(selection.fields);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [importing, setImporting] = useState(false);
  const [unit, setUnit] = useState(() =>
    fields.durationMinutes && fields.durationMinutes % 1440 === 0
      ? 1440
      : fields.durationMinutes && fields.durationMinutes % 60 === 0
        ? 60
        : 1,
  );
  function change<K extends keyof EventFields>(key: K, value: EventFields[K]) {
    if (key === "day") touched.current.day = true;
    if (key === "time") touched.current.time = true;
    setFields((previous) => ({ ...previous, [key]: value }));
  }
  function requestClose() {
    if (busy || importing) return;
    if (JSON.stringify(fields) !== JSON.stringify(selection.fields))
      setConfirmClose(true);
    else close();
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await mutate(
        "events",
        {
          action: selection.original ? "update" : "create",
          id: selection.id,
          fields,
          revision: selection.original?.updatedAt,
        },
        "POST",
        false,
      );
      saved("Event saved to your timeline.");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not save this event.",
      );
    }
  }
  async function remove() {
    try {
      await mutate(
        "events",
        {
          action: "delete",
          id: selection.id,
          revision: selection.original?.updatedAt,
        },
        "POST",
        false,
      );
      saved("Event deleted.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not delete this event.",
      );
    }
  }
  const option = eventOption(fields);
  const fromNotes = fields.source === "notes";
  const noteInput = (
    <label>
      {fromNotes ? "Original note" : "Notes"}
      <textarea
        ref={node => {
          if (node && fromNotes && focusNote.current) {
            focusNote.current = false;
            node.focus();
          }
        }}
        rows={fromNotes ? 5 : 3}
        maxLength={16000}
        placeholder={
          fromNotes
            ? "Paste the note in your own words…"
            : "Anything else you want to keep…"
        }
        value={fields.note}
        onChange={(e) => change("note", e.target.value)}
      />
    </label>
  );
  return (
    <ResponsiveModal
      open
      title={
        selection.original
          ? "Edit event"
          : fromNotes
            ? "Log from notes"
            : "Log an event"
      }
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
      headerVariant="intake"
      context={option.category}
      contextDetail={
        fields.day
          ? formatDay(fields.day, {
              weekday: "short",
              month: "short",
              year: "numeric",
            })
          : "Choose the date"
      }
      headerSeparator={false}
      showFooterNavigation={false}
      interactionLocked={busy || importing}
    >
      {confirmClose ? (
        <div role="alert" className={s.confirm}>
          Discard your unsaved changes?
          <div className={s.actions}>
            <button type="button" onClick={() => setConfirmClose(false)}>
              Keep editing
            </button>
            <button type="button" onClick={close}>
              Discard changes
            </button>
          </div>
        </div>
      ) : (
        <form
          className={s.form}
          style={eventTone(option)}
          onSubmit={submit}
          data-reference-day={fields.day ? eventTrackingDay(fields) : undefined}
        >
          <header className={s.imprint}>
            <span className={s.seal} key={option.id}>
              <EventMark option={option} size={34} />
            </span>
            <div>
              <small>
                {fromNotes ? "Transcribed from notes" : "Event record"}
              </small>
              <h3>
                {option.id === "custom"
                  ? fields.title.trim() || "A moment to keep"
                  : option.name}
              </h3>
              <span>
                {[
                  fields.time || "Time unspecified",
                  fields.ongoing ? "Ongoing" : null,
                  fields.intensity && `Intensity ${fields.intensity}/10`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
            <svg
              aria-hidden="true"
              viewBox="0 0 160 100"
              preserveAspectRatio="xMaxYMid slice"
            >
              {Array.from({ length: 10 }, (_, i) => (
                <path
                  key={i}
                  d={`M-12 ${94 - i * 4} C48 ${96 - i * 6},42 ${8 - i * 4},85 ${25 + i * 2} S140 ${94 - i * 4},175 ${8 + i * 2}`}
                />
              ))}
            </svg>
          </header>
          {!fromNotes && !selection.original && (
            <button type="button" className={s.quiet} onClick={() => {
              focusNote.current = true;
              setFields(current => ({...current, source:"notes", day:touched.current.day ? current.day : "", time:touched.current.time ? current.time : ""}));
            }}>
              Transcribe an event from notes
            </button>
          )}
          {fromNotes && (
            <div className={s.group}>
              {noteInput}
              {!fields.note && (
                <label className={s.file}>
                  Or open a text or Markdown file
                  <input
                    type="file"
                    accept=".txt,.md,.markdown,text/plain,text/markdown"
                    disabled={importing}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      e.target.value = "";
                      setError("");
                      setImporting(true);
                      try {
                        if (file.size > 64000)
                          throw new Error(
                            "Choose a note of 16,000 characters or fewer.",
                          );
                        const value = await file.text();
                        if (value.length > 16000)
                          throw new Error(
                            "Choose a note of 16,000 characters or fewer.",
                          );
                        change("note", value);
                      } catch (reason) {
                        setError(
                          reason instanceof Error
                            ? reason.message
                            : "Could not open this file.",
                        );
                      } finally {
                        setImporting(false);
                      }
                    }}
                  />
                </label>
              )}
            </div>
          )}
          <fieldset className={s.group}>
            <legend>What happened?</legend>
            <EventPicker
              events={data?.events ?? []}
              selected={option}
              onSelect={(next, customTitle) =>
                setFields((previous) => ({
                  ...previous,
                  optionId: next.id,
                  kind: eventKindFor(next),
                  ...(customTitle && { title: customTitle }),
                }))
              }
            />
            <label>
              Short title <small>Optional</small>
              <input
                maxLength={120}
                value={fields.title}
                placeholder="In your own words"
                onChange={(e) => change("title", e.target.value)}
              />
            </label>
            <div className={s.pair}>
              <label>
                Event date
                <input
                  type="date"
                  required
                  max={toLocalInput(new Date(), timezone).slice(0, 10)}
                  value={fields.day}
                  onChange={(e) => change("day", e.target.value)}
                />
              </label>
              <label>
                Start time <small>Optional</small>
                <input
                  type="time"
                  value={fields.time}
                  onChange={(e) => change("time", e.target.value)}
                />
              </label>
            </div>
          </fieldset>
          <fieldset className={s.group}>
            <legend>Peak intensity</legend>
            <p>How intense did it feel to you at its strongest?</p>
            <div className={s.scale}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <label key={n}>
                  <input
                    type="radio"
                    name="intensity"
                    value={n}
                    checked={fields.intensity === n}
                    onChange={() => change("intensity", n)}
                  />
                  <span>{n}</span>
                </label>
              ))}
            </div>
            <div className={s.endpoints}>
              <span>1 · Barely noticeable</span>
              <span>10 · Most intense</span>
            </div>
            <button
              type="button"
              className={s.quiet}
              disabled={fields.intensity === null}
              onClick={() => change("intensity", null)}
            >
              {fields.intensity === null ? "Unrated" : "Clear rating"}
            </button>
          </fieldset>
          <details className={s.group}>
            <summary>
              Duration & observations <ChevronDown />
            </summary>
            <label className={s.checkbox}>
              <input
                type="checkbox"
                checked={fields.ongoing}
                onChange={(e) =>
                  setFields({
                    ...fields,
                    ongoing: e.target.checked,
                    durationMinutes: e.target.checked
                      ? null
                      : fields.durationMinutes,
                  })
                }
              />{" "}
              Still ongoing
            </label>
            {!fields.ongoing && (
              <div className={s.pair}>
                <label>
                  Approximate duration
                  <input
                    type="number"
                    min={1}
                    max={Math.floor(5256000 / unit)}
                    step={1}
                    value={
                      fields.durationMinutes === null
                        ? ""
                        : fields.durationMinutes / unit
                    }
                    onChange={(e) =>
                      change(
                        "durationMinutes",
                        e.target.value ? Number(e.target.value) * unit : null,
                      )
                    }
                  />
                </label>
                <label>
                  Unit
                  <select
                    value={unit}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      if (fields.durationMinutes !== null)
                        change(
                          "durationMinutes",
                          (fields.durationMinutes / unit) * next,
                        );
                      setUnit(next);
                    }}
                  >
                    <option value={1}>Minutes</option>
                    <option value={60}>Hours</option>
                    <option value={1440}>Days</option>
                  </select>
                </label>
              </div>
            )}
            <div className={s.tags} aria-label="What you noticed">
              {observations.map((label) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={fields.observations.includes(label)}
                  onClick={() =>
                    change(
                      "observations",
                      fields.observations.includes(label)
                        ? fields.observations.filter((item) => item !== label)
                        : [...fields.observations, label],
                    )
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </details>
          <details className={s.group}>
            <summary>
              Context, support & reflection <ChevronDown />
            </summary>
            {detailFields.map(([key, label, hint]) => (
              <label key={key}>
                {label}
                <textarea
                  maxLength={2000}
                  rows={2}
                  placeholder={hint}
                  value={fields[key]}
                  onChange={(e) => change(key, e.target.value)}
                />
              </label>
            ))}
            {!fromNotes && noteInput}
          </details>
          {error && (
            <p role="alert" className={s.error}>
              {error}
            </p>
          )}
          <button
            className={s.primary}
            type="submit"
            disabled={busy || importing}
          >
            <Check /> Save event
          </button>
          {selection.original && (
            <button
              type="button"
              className={s.quiet}
              onClick={() => setConfirmDelete(true)}
            >
              Delete event
            </button>
          )}
          {confirmDelete && (
            <div className={s.confirm}>
              Delete this event from your timeline?
              <div className={s.actions}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                >
                  Keep event
                </button>
                <button type="button" disabled={busy} onClick={remove}>
                  Confirm deletion
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </ResponsiveModal>
  );
}
