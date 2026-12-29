"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  ArrowUp,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Feather,
  FileInput,
  PenLine,
  Shuffle,
  Sparkles,
  Stamp,
} from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatDay, shiftDayKey, toLocalInput } from "@/lib/domain";
import {
  durationLabel,
  newEvent,
  type JournalEvent,
  type EventFields,
} from "@/features/events/event";
import { eventOption } from "@/features/events/event-catalog";
import { EventMark, eventTone } from "@/features/events/event-mark";
import type { Selection } from "@/features/events/event-journal";
import type { JournalLibraryEntry } from "./lib/journal-library";
import {
  eventTrackingDay,
  groupMoments,
  notebookMoments,
  periodLabel,
  periodStart,
  type Grouping,
} from "./lib/notebook";
import s from "./notebook.module.css";

const Editor = dynamic(() =>
  import("@/features/events/event-journal").then(
    (module) => module.EventEditor,
  ),
);
const Markdown = dynamic(() =>
  import("./reflection-markdown").then((module) => module.ReflectionMarkdown),
);
const blankEvents: JournalEvent[] = [];
const preference = "pill-happens.journal.grouping";
function getGrouping(): Grouping {
  try {
    return localStorage.getItem(preference) === "month" ? "month" : "week";
  } catch {
    return "week";
  }
}
function subscribePreference(update: () => void) {
  window.addEventListener("storage", update);
  return () => window.removeEventListener("storage", update);
}
const count = (n: number, singular: string, plural = singular + "s") =>
  n + " " + (n === 1 ? singular : plural);
type OpenDay = (day: string, opener: HTMLButtonElement, read: boolean) => void;

function EventLeaf({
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
      className={s.event}
      style={eventTone(option)}
      onToggle={(e) => setExpanded(e.currentTarget.open)}
    >
      <summary>
        <i className={s.stamp}>
          <EventMark option={option} />
        </i>
        <div className={s.eventCopy}>
          <small>
            {option.category} <span>·</span> {event.time || "Time unspecified"}
          </small>
          <strong>{event.title || option.name}</strong>
          <span>
            {[
              event.title && option.name,
              formatDay(event.day, { weekday: "short", month: "short" }),
              event.ongoing
                ? "Ongoing"
                : event.durationMinutes
                  ? durationLabel(event.durationMinutes)
                  : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>
        {event.intensity !== null && (
          <span
            className={s.score}
            aria-label={`Intensity ${event.intensity} out of ten`}
          >
            <b>{event.intensity}</b>/10
          </span>
        )}
        <ChevronDown className={s.chev} size={16} />
      </summary>
      {expanded && (
        <div className={s.eventBody}>
          {event.observations.length > 0 && (
            <p>
              <b>What you noticed</b>
              {event.observations.join(" · ")}
            </p>
          )}
          {fields.map(
            ([label, value]) =>
              value && (
                <div key={label}>
                  <b>{label}</b>
                  <Markdown value={value} day={eventTrackingDay(event)} />
                </div>
              ),
          )}
          <div className={s.actions}>
            <button className={s.smallAction} onClick={edit}>
              <PenLine size={15} /> Edit event
            </button>
            <button onClick={showSimilar}>
              <Stamp size={15} />
              See events of this type
            </button>
          </div>
        </div>
      )}
    </details>
  );
}
export function NotebookFeed({
  pages,
  events = blankEvents,
  zone,
  today,
  onDay,
}: {
  pages: JournalLibraryEntry[];
  events?: JournalEvent[];
  zone: string;
  today: string;
  onDay: OpenDay;
}) {
  const stored = useSyncExternalStore(
    subscribePreference,
    getGrouping,
    () => "week" as Grouping,
  );
  const [sessionGrouping, setSessionGrouping] = useState<Grouping | null>(null);
  const by = sessionGrouping ?? stored;
  const [selection, setSelection] = useState<Selection | null>(null);
  const [message, setMessage] = useState("");
  const [eventFilter, setEventFilter] = useState<ReturnType<
    typeof eventOption
  > | null>(null);
  const [limit, setLimit] = useState(40);
  const [date, setDate] = useState(today);
  const head = useRef<HTMLHeadingElement>(null);
  const linked = useSearchParams().get("event");
  const moments = useMemo(
    () => notebookMoments(pages, events, zone),
    [pages, events, zone],
  );
  const target = useMemo(
    () =>
      linked
        ? moments.findIndex((m) => m.kind === "event" && m.event.id === linked)
        : -1,
    [linked, moments],
  );
  const matching = useMemo(
    () =>
      eventFilter
        ? moments.filter(
            (item) =>
              item.kind === "event" &&
              eventOption(item.event).id === eventFilter.id,
          )
        : moments,
    [moments, eventFilter],
  );
  const groups = useMemo(
    () => groupMoments(matching.slice(0, limit), by),
    [matching, limit, by],
  );
  const pinned = target >= limit && !eventFilter ? moments[target] : undefined;
  function showType(event: JournalEvent) {
    setEventFilter(eventOption(event));
    setLimit(40);
    head.current?.focus();
    head.current?.scrollIntoView({ block: "center" });
  }
  function editEvent(event: JournalEvent) {
    setSelection({ id: event.id, fields: event, original: event });
  }
  const stats = useMemo(() => {
    const weeks = Array.from({ length: 8 }, (_, i) => ({
      day: shiftDayKey(periodStart(today, "week"), (i - 7) * 7),
      pages: 0,
      events: 0,
    }));
    const first = weeks[0].day;
    for (const moment of moments) {
      if (moment.day < first || moment.day > today) continue;
      const week = weeks.find((w) => w.day === periodStart(moment.day, "week"));
      if (week) week[moment.kind === "event" ? "events" : "pages"]++;
    }
    return {
      words: pages.reduce((n, p) => n + p.words, 0),
      weeks,
      peak: Math.max(1, ...weeks.map((w) => w.pages + w.events)),
    };
  }, [moments, pages, today]);
  function start(source: EventFields["source"]) {
    setMessage("");
    setSelection({
      id: crypto.randomUUID(),
      fields: newEvent(toLocalInput(new Date(), zone), source),
    });
  }
  return (
    <div className={s.canvas}>
      <header className={s.mast}>
        <div>
          <h2 ref={head} tabIndex={-1}>
            Field notes
          </h2>
          <p>
            {count(pages.length, "writing day")} <span>·</span>{" "}
            {count(events.length, "event")}
          </p>
        </div>
        <ToggleGroup<Grouping>
          className={s.groupSwitch}
          aria-label="Group journal by"
          value={[by]}
          onValueChange={([next]) => {
            if (!next) return;
            setSessionGrouping(next);
            try {
              localStorage.setItem(preference, next);
            } catch {}
          }}
        >
          <ToggleGroupItem value="week">Week</ToggleGroupItem>
          <ToggleGroupItem value="month">Month</ToggleGroupItem>
        </ToggleGroup>
      </header>
      <div className={s.actions}>
        <button onClick={(e) => onDay(today, e.currentTarget, false)}>
          <Feather /> Write a page
        </button>
        <button onClick={() => start("direct")}>
          <Stamp /> Log event
        </button>
        <button
          aria-label="Log an event from notes"
          title="Log an event from notes"
          onClick={() => start("notes")}
        >
          <FileInput /> <span>From notes</span>
        </button>
      </div>
      <p role="status" className={s.message}>
        {message ||
          (linked && target === -1
            ? "This event is unavailable in this journal."
            : "")}
      </p>
      {eventFilter && (
        <div className={s.filtered}>
          <span>
            {eventFilter.name} · {count(matching.length, "event")}
          </span>
          <button
            className={s.smallAction}
            onClick={() => setEventFilter(null)}
          >
            Show all entries
          </button>
        </div>
      )}
      {pinned?.kind === "event" && (
        <section aria-label="Referenced event" className={s.pinned}>
          <h3>Referenced event</h3>
          <EventLeaf
            event={pinned.event}
            linked
            edit={() => editEvent(pinned.event)}
            showSimilar={() => showType(pinned.event)}
          />
        </section>
      )}
      {!moments.length && (
        <section className={s.empty}>
          <BookOpen />
          <h3>Your first page is open.</h3>
          <p>
            Write a few lines or save a moment with its date. Both will appear
            here.
          </p>
        </section>
      )}
      {groups.map(([key, items]) => {
        const writing = items.filter((item) => item.kind === "writing").length;
        return (
          <section
            className={s.period}
            key={key}
            aria-label={periodLabel(key, by)}
          >
            <header>
              <span>
                {key === periodStart(today, by)
                  ? "This " + by
                  : by === "week"
                    ? "Week of"
                    : "Month"}
              </span>
              <h3>{periodLabel(key, by)}</h3>
              <small>
                {count(writing, "page")} ·{" "}
                {count(items.length - writing, "event")}
                {items.at(-1) === matching[limit - 1] &&
                limit < matching.length &&
                periodStart(matching[limit].day, by) === key
                  ? " shown"
                  : ""}
              </small>
            </header>
            {items.map((item) =>
              item.kind === "event" ? (
                <EventLeaf
                  key={item.key}
                  event={item.event}
                  linked={linked === item.event.id}
                  edit={() => editEvent(item.event)}
                  showSimilar={() => showType(item.event)}
                />
              ) : (
                <article className={s.page} key={item.key}>
                  <button
                    className={s.read}
                    onClick={(e) => onDay(item.day, e.currentTarget, true)}
                  >
                    <small>
                      <Feather size={14} />
                      {formatDay(item.day, {
                        weekday: "short",
                        month: "short",
                      })}{" "}
                      <span>·</span> {count(item.page.words, "word")}
                    </small>
                    <h4>{item.page.title}</h4>
                    <p>
                      {item.page.excerpt.startsWith(item.page.title + " ")
                        ? item.page.excerpt.slice(item.page.title.length + 1)
                        : item.page.excerpt}
                    </p>
                  </button>
                  <button
                    className={s.editPage}
                    aria-label={"Edit writing for " + item.day}
                    onClick={(e) => onDay(item.day, e.currentTarget, false)}
                  >
                    <PenLine size={16} />
                  </button>
                </article>
              ),
            )}
          </section>
        );
      })}
      {limit < matching.length && (
        <button className={s.smallAction} onClick={() => setLimit(limit + 40)}>
          Show older entries <ChevronDown size={16} />
        </button>
      )}
      <div className={s.divider} role="separator">
        <Feather size={19} />
      </div>
      <footer className={s.colophon}>
        <div className={s.impression} aria-hidden="true">
          <BookOpen size={44} />
          <Sparkles size={16} />
        </div>
        <h3>In the margins</h3>
        <p>
          <strong>{stats.words.toLocaleString()}</strong>{" "}
          {stats.words === 1 ? "word" : "words"} across{" "}
          {count(pages.length, "page")}. {count(events.length, "moment")}{" "}
          recorded alongside.
        </p>
        <figure className={s.chart}>
          <figcaption>
            Eight weeks in ink{" "}
            <span>
              Pages <i /> Events <i />
            </span>
          </figcaption>
          <div>
            {stats.weeks.map((w) => (
              <span
                key={w.day}
                title={
                  periodLabel(w.day, "week") +
                  " · " +
                  count(w.pages, "page") +
                  " · " +
                  count(w.events, "event")
                }
                aria-label={
                  periodLabel(w.day, "week") +
                  " · " +
                  count(w.pages, "page") +
                  " · " +
                  count(w.events, "event")
                }
              >
                <i style={{ height: (w.pages / stats.peak) * 100 + "%" }} />
                <b style={{ height: (w.events / stats.peak) * 100 + "%" }} />
              </span>
            ))}
          </div>
        </figure>
        <div className={s.tools}>
          <button
            disabled={!pages.length}
            onClick={(e) =>
              onDay(
                pages[Math.floor(Math.random() * pages.length)].day,
                e.currentTarget,
                true,
              )
            }
          >
            <Shuffle />
            Rediscover a page
          </button>
          <button
            onClick={() => {
              head.current?.focus();
              head.current?.scrollIntoView({ block: "center" });
            }}
          >
            <ArrowUp />
            Back to entries
          </button>
        </div>
        <form
          className={s.dateJump}
          onSubmit={(e) => {
            e.preventDefault();
            const button = e.currentTarget.querySelector("button");
            if (button && date && date <= today) onDay(date, button, false);
          }}
        >
          <label>
            <CalendarDays size={15} />
            Write for another day
            <input
              type="date"
              required
              max={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <button>Open day</button>
        </form>
      </footer>
      {selection && (
        <Editor
          key={selection.id}
          selection={selection}
          timezone={zone}
          close={() => setSelection(null)}
          saved={(msg) => {
            setMessage(msg);
            setSelection(null);
          }}
        />
      )}
    </div>
  );
}
