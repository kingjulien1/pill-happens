"use client";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Orbit, ChevronDown } from "lucide-react";
import { useJournalState } from "@/providers/journal-provider";
import { toast } from "@/features/notifications/journal-toast";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { formatDay, toLocalInput } from "@/lib/domain";
import {
  eventRatings,
  observations,
  type EventFields,
  type JournalEvent,
} from "./event";
import { eventOption, eventKindFor } from "./event-catalog";
import { EventMark, eventTone } from "./event-mark";
import { eventTrackingDay } from "@/features/journal/lib/notebook";
import { EventPicker } from "./event-picker";
import s from "./events.module.css";

import { DialogSubsectionHeader } from "@/components/dialogs/dialog-subsection";
import { IntakeActionButton } from "@/components/buttons/experimental-button";
import { CheckInRating } from "@/features/check-ins/check-in-rating";
import { EventNoteInput } from "./event-note-input";

function EventSection({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className={s.eventSection} aria-labelledby={id}>
      <DialogSubsectionHeader
        caption={title}
        headingId={id}
        detail={detail}
        abbreviate={false}
      />
      <div className={s.group}>{children}</div>
    </section>
  );
}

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
  saved: () => void;
}) {
  const { data, mutate, busy } = useJournalState();
  const ratingsId = useId();
  const touched = useRef({ day: false, time: false });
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
      const result = await mutate(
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
      const event = result.data.events?.find((e) => e.id === selection.id);
      if (!event)
        throw new Error(
          "The event could not be confirmed. Your form is still open.",
        );
      const option = eventOption(event);
      toast.success(event.title || option.name, {
        icon: <EventMark option={option} />,
        journalScope: result.notificationScope,
        heading: selection.original
          ? "Journal event updated"
          : "Journal event logged",
        details: {
          facts: [
            { label: "Event", value: option.name },
            {
              label: "Recorded for",
              value: [formatDay(event.day), event.time]
                .filter(Boolean)
                .join(" · "),
            },
            ...eventRatings
              .filter((r) => event[r.key] != null)
              .map((r) => ({ label: r.label, value: event[r.key] + " / 10" })),
          ],
          links: [
            {
              label: "Open recorded event",
              href: "/journal?event=" + encodeURIComponent(event.id),
            },
          ],
        },
      });
      saved();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not save this event.",
      );
    }
  }
  async function remove() {
    const original = selection.original;
    if (!original) return;
    try {
      const result = await mutate(
        "events",
        {
          action: "delete",
          id: selection.id,
          revision: selection.original?.updatedAt,
        },
        "POST",
        false,
      );
      toast.success(original.title || eventOption(original).name, {
        icon: <EventMark option={eventOption(original)} />,
        journalScope: result.notificationScope,
        heading: "Journal event removed",
        details: {
          facts: [{ label: "Recorded for", value: formatDay(original.day) }],
          links: [{ label: "Open journal", href: "/journal" }],
        },
      });
      saved();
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
  const dayLabel = fields.day
    ? formatDay(fields.day, { weekday: "short", month: "short" })
    : "Choose a date";
  const rated = eventRatings.filter(({ key }) => fields[key] != null).length;
  function importNote(value: string) {
    setFields((current) => ({
      ...current,
      source: "notes",
      note: value,
      day:
        !selection.original &&
        current.source !== "notes" &&
        !touched.current.day
          ? ""
          : current.day,
      time:
        !selection.original &&
        current.source !== "notes" &&
        !touched.current.time
          ? ""
          : current.time,
    }));
  }
  return (
    <ResponsiveModal
      open
      title={
        <>
          {selection.original ? "Edit event" : "Log an event"}{" "}
          <span className={s.headerDetail}>
            · {selection.original ? "Saved record" : "New record"}
          </span>
        </>
      }
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
      headerVariant="intake"
      context={
        <span className={s.headerLine}>
          <span>
            {dayLabel} · {fromNotes ? "From notes" : "Journal"}
          </span>
          <span>{fields.time || "Time optional"}</span>
        </span>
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
            <span className={s.orbit} aria-hidden="true">
              <Orbit size={40} />
            </span>
            <div>
              <small>{option.category}</small>
              <h3>
                {fields.title.trim() ||
                  (option.id === "custom" ? "A moment to keep" : option.name)}
              </h3>
              <span>
                <b>{fields.time || "Time open"}</b> · {dayLabel}
                {fields.ongoing && " · Ongoing"}
              </span>
            </div>
          </header>
          <EventSection
            title="What happened?"
            detail={fields.optionId ? "Selected" : "Choose a type"}
          >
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
          </EventSection>
          <EventSection
            title="Your note"
            detail={fromNotes ? "Transcribed" : "In your words"}
          >
            <EventNoteInput
              note={fields.note}
              onChange={(value) =>
                selection.original ? change("note", value) : importNote(value)
              }
              onImport={importNote}
              busy={busy || importing}
              onBusy={setImporting}
            />
          </EventSection>
          <EventSection
            title="How it felt"
            detail={rated + " of " + eventRatings.length + " rated"}
          >
            <div className={s.ratings}>
              {eventRatings.map(({ key, label, low, high }) => (
                <CheckInRating
                  key={key}
                  id={ratingsId + key}
                  name={key}
                  label={label}
                  low={low}
                  high={high}
                  spectrum
                  value={fields[key] ?? null}
                  disabled={busy || importing}
                  onChange={(value) => change(key, value)}
                />
              ))}
            </div>
          </EventSection>
          <EventSection title="Event details" detail="Optional">
            <details className={s.fold}>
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
            <details className={s.fold}>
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
            </details>
          </EventSection>
          {error && (
            <p role="alert" className={s.error}>
              {error}
            </p>
          )}
          <IntakeActionButton
            type="submit"
            data-intake-submit
            disabled={busy || importing}
          >
            {busy
              ? "Saving…"
              : selection.original
                ? "Save changes"
                : "Save event"}
          </IntakeActionButton>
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
