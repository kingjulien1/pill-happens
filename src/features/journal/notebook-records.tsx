"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  BookOpenText,
  ChevronDown,
  CornerDownLeft,
  FileInput,
  ListFilter,
} from "lucide-react";
import { formatDay } from "@/lib/domain";
import { eventRatings, durationLabel, type JournalEvent } from "@/features/events/event";
import { eventOption } from "@/features/events/event-catalog";
import { EventMark, eventTone } from "@/features/events/event-mark";
import { eventTrackingDay } from "./lib/notebook";
import type { JournalLibraryEntry } from "./lib/journal-library";
import { localJournalHeadline } from "./lib/local-journal-headline";
import type { OpenDay } from "./notebook-feed";
import s from "./notebook.module.css";

const Markdown = dynamic(() =>
  import("./reflection-markdown").then((m) => m.ReflectionMarkdown),
);
const shortDate = (day: string) =>
  formatDay(day, { weekday: "short", month: "short" });

export function WritingRow({
  page,
  headline,
  onDay,
}: {
  page: JournalLibraryEntry;
  headline?: string;
  onDay: OpenDay;
}) {
  const title = useMemo(()=>headline || localJournalHeadline(page.value,page.day) || page.title,[headline,page.value,page.day,page.title]);
  const excerpt = page.excerpt;
  return (
    <article className={s.record} data-record-kind="writing" data-headline-day={page.day} data-headline-revision={page.checkIn.updatedAt}>
      <button
        className={s.read}
        type="button"
        onClick={(e) => onDay(page.day, e.currentTarget, true)}
        aria-label={"Read " + title + ", " + shortDate(page.day)}
      >
        <span className={s.tile} aria-hidden="true">
          <BookOpenText />
        </span>
        <span className={s.copy}>
          <strong className={s.writingTitle} data-writing-title>
            {title}
          </strong>
          {excerpt && <span className={s.excerpt}>{excerpt}</span>}
          <span className={s.metadata}>
            <time dateTime={page.day}>{shortDate(page.day)}</time>
            <span>
              {page.words} {page.words === 1 ? "word" : "words"}
            </span>
            {page.readingMinutes > 1 && (
              <span>{page.readingMinutes} min read</span>
            )}
          </span>
        </span>
      </button>
    </article>
  );
}

export function EventRow({
  event,
  linked,
  edit,
  showSimilar,
}: {
  event: JournalEvent;
  linked: boolean;
  edit: () => void;
  showSimilar: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const el = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (linked && el.current) {
      el.current.open = true;
      el.current.scrollIntoView({ block: "center" });
      el.current.querySelector("summary")?.focus({ preventScroll: true });
    }
  }, [linked]);
  const option = eventOption(event);
  const trackingDay = eventTrackingDay(event);
  const fields = [
    ["Context", event.context],
    ["Impact", event.impact],
    ["Support", event.support],
    ["To remember", event.followUp],
    [event.source === "notes" ? "Original note" : "Notes", event.note],
  ];
  return (
    <details
      ref={el}
      id={"event-" + event.id}
      className={s.record}
      data-record-kind="event"
      style={eventTone(option)}
      onToggle={(e) => setExpanded(e.currentTarget.open)}
    >
      <summary className={s.eventSummary}>
        <span className={s.tile}>
          <EventMark option={option} size={16} />
        </span>
        <span className={s.copy}>
          <strong className={s.eventTitle}>{event.title || option.name}</strong>
          <span className={s.metadata}>
            <time dateTime={event.day + (event.time ? "T" + event.time : "")}>
              {shortDate(event.day)}
              {event.time && " · " + event.time}
            </time>
            {event.ongoing ? (
              <span>Ongoing</span>
            ) : (
              !!event.durationMinutes && (
                <span>{durationLabel(event.durationMinutes)}</span>
              )
            )}
            {!event.ongoing &&
              !event.durationMinutes &&
              event.source === "notes" && <span>From notes</span>}
            {trackingDay !== event.day && (
              <span className={s.trackingDay}>
                <CornerDownLeft size={11} aria-hidden="true" /> Tracked{" "}
                {shortDate(trackingDay)}
              </span>
            )}
          </span>
        </span>
        {event.intensity !== null && (
          <span
            className={s.score}
            aria-label={`Intensity ${event.intensity} out of ten`}
            title="Recorded intensity"
          >
            <b>{event.intensity}</b>
            <span>/10</span>
          </span>
        )}
        <ChevronDown className={s.chev} size={15} aria-hidden="true" />
      </summary>
      {expanded && (
        <div className={s.eventBody}>
          <div className={s.eventContext}>
            <span>
              {option.category}
              {event.title &&
                event.title !== option.name &&
                " · " + option.name}
            </span>
            {event.source === "notes" && (
              <span>
                <FileInput size={12} aria-hidden="true" /> From notes
              </span>
            )}
          </div>
          {eventRatings.some(({key})=>event[key] != null) && <dl className={s.eventRatings}>
            {eventRatings.map(({key,label})=>event[key]!=null && <div key={key}><dt>{label}</dt><dd>{event[key]} / 10</dd></div>)}
          </dl>}
          {(event.observations.length > 0 || fields.some(([, v]) => v)) && (
            <dl className={s.details}>
              {event.observations.length > 0 && (
                <div>
                  <dt>Observations</dt>
                  <dd>{event.observations.join(" · ")}</dd>
                </div>
              )}
              {fields.map(
                ([label, value]) =>
                  value && (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>
                        <Markdown value={value} day={trackingDay} />
                      </dd>
                    </div>
                  ),
              )}
            </dl>
          )}
          <div className={s.eventActions}>
            <button type="button" onClick={edit}>
              Edit event
            </button>
            <button
              type="button"
              onClick={showSimilar}
              aria-label="See events of this type"
            >
              <ListFilter /> Similar events
            </button>
          </div>
        </div>
      )}
    </details>
  );
}
