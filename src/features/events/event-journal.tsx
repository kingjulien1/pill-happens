"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Activity,
  BookOpen,
  Check,
  ChevronDown,
  CircleDot,
  Feather,
  FileText,
  Plus,
  Wind,
  Waves,
  CloudRain,
  type LucideIcon,
} from "lucide-react";
import { useJournalState } from "@/providers/journal-provider";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { formatDay, toLocalInput } from "@/lib/domain";
import {
  chronological,
  durationLabel,
  eventKinds,
  newEvent,
  observations,
  type EventFields,
  type EventKind,
  type JournalEvent,
} from "./event";
import s from "./events.module.css";

const symbols: Record<EventKind, LucideIcon> = {
  "Panic attack": Activity,
  "Anxiety attack": Wind,
  "Depressive episode": CloudRain,
  "Other event": CircleDot,
};
const detailFields = [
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

type Selection = { id: string; fields: EventFields; original?: JournalEvent };

export function EventJournal() {
  const { data, error, refresh } = useJournalState();
  const [selection, select] = useState<Selection | null>(null);
  const [filter, setFilter] = useState("All events");
  const [message, setMessage] = useState("");
  const entries = useMemo(
    () => [...(data?.events ?? [])].sort(chronological),
    [data?.events],
  );
  if (!data)
    return (
      <div className={s.page} role="status">
        {error ? (
          <>
            {error} <button onClick={() => void refresh()}>Try again</button>
          </>
        ) : (
          "Opening your event journal…"
        )}
      </div>
    );
  const timezone = data.settings.timezone;
  const visible = entries.filter(
    (entry) => filter === "All events" || entry.kind === filter,
  );
  function start(source: EventFields["source"]) {
    setMessage("");
    select({
      id: crypto.randomUUID(),
      fields: newEvent(toLocalInput(new Date(), timezone), source),
    });
  }
  return (
    <section className={s.page} aria-label="Event journal">
      <div className={s.intro}>
        <div className={s.emblem}>
          <Waves aria-hidden="true" />
        </div>
        <h2>Record an event</h2>
        <p>
          Capture how a moment felt, what was happening, and what helped. A date
          and event type are enough to start.
        </p>
        <div className={s.actions}>
          <button className={s.primary} onClick={() => start("direct")}>
            <Plus /> Log event
          </button>
          <button onClick={() => start("notes")}>
            <FileText /> From notes
          </button>
        </div>
      </div>
      <div className={s.timelineHead}>
        <h2>Your timeline</h2>
        <span>
          {entries.length} {entries.length === 1 ? "event" : "events"}
        </span>
      </div>
      {entries.length > 0 && (
        <label className={s.filter}>
          Show{" "}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All events</option>
            {eventKinds.map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </select>
        </label>
      )}
      <div role="status" className={s.status}>
        {message}
      </div>
      {!visible.length && (
        <div className={s.empty}>
          <BookOpen />
          <p>
            {entries.length
              ? "No events of this type yet."
              : "Your first event will appear here, on the day it happened."}
          </p>
        </div>
      )}
      {visible.map((entry, index) => {
        const Icon = symbols[entry.kind];
        return (
          <div key={entry.id}>
            {visible[index - 1]?.day !== entry.day && (
              <h3 className={s.date}>
                {formatDay(entry.day, {
                  weekday: "short",
                  month: "short",
                  year: "numeric",
                })}
              </h3>
            )}
            <details className={s.record}>
              <summary>
                <span className={s.kindIcon} data-kind={entry.kind}>
                  <Icon />
                </span>
                <span className={s.recordTitle}>
                  <strong>{entry.title || entry.kind}</strong>
                  <small>
                    {[
                      entry.title && entry.kind,
                      entry.time || "Time unknown",
                      entry.ongoing
                        ? "Ongoing"
                        : entry.durationMinutes &&
                          durationLabel(entry.durationMinutes),
                      entry.source === "notes" && "From notes",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </span>
                <span
                  className={s.score}
                  aria-label={
                    entry.intensity
                      ? `Intensity ${entry.intensity} out of 10`
                      : "Intensity unrated"
                  }
                >
                  {entry.intensity ? (
                    <>
                      <b>{entry.intensity}</b>/10
                    </>
                  ) : (
                    "Unrated"
                  )}
                </span>
                <ChevronDown size={16} />
              </summary>
              <div className={s.recordBody}>
                {entry.observations.length > 0 && (
                  <p>
                    <b>What you noticed</b>
                    {entry.observations.join(" · ")}
                  </p>
                )}
                {detailFields.map(
                  ([key, label]) =>
                    entry[key] && (
                      <p key={key}>
                        <b>{label}</b>
                        {entry[key]}
                      </p>
                    ),
                )}
                {entry.note && (
                  <p>
                    <b>
                      {entry.source === "notes" ? "Original note" : "Notes"}
                    </b>
                    {entry.note}
                  </p>
                )}
                <button
                  onClick={() => {
                    setMessage("");
                    select({ id: entry.id, fields: entry, original: entry });
                  }}
                >
                  <Feather /> Edit event
                </button>
              </div>
            </details>
          </div>
        );
      })}
      {selection && (
        <EventEditor
          key={selection.id}
          selection={selection}
          timezone={timezone}
          close={() => select(null)}
          saved={(msg) => {
            setMessage(msg);
            setFilter("All events");
            select(null);
          }}
        />
      )}
    </section>
  );
}

function EventEditor({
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
  const { mutate, busy } = useJournalState();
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
  const fromNotes = fields.source === "notes";
  const noteInput = (
    <label>
      {fromNotes ? "Original note" : "Notes"}
      <textarea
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
        <form className={s.form} onSubmit={submit}>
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
            <div className={s.kindGrid}>
              {eventKinds.map((kind) => {
                const Icon = symbols[kind];
                return (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={fields.kind === kind}
                    onClick={() => change("kind", kind)}
                  >
                    <Icon />
                    {kind}
                  </button>
                );
              })}
            </div>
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
