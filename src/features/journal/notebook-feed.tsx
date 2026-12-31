"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import { toast } from "@/features/notifications/journal-toast";
import { useJournalState } from "@/providers/journal-provider";
import { useSearchParams } from "next/navigation";
import {
  AudioLines,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ListFilter,
  PenLine,
} from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toLocalInput } from "@/lib/domain";
import {
  newEvent,
  type JournalEvent,
  type EventFields,
} from "@/features/events/event";
import { eventOption } from "@/features/events/event-catalog";
import type { Selection } from "@/features/events/event-journal";
import type { JournalLibraryEntry } from "./lib/journal-library";
import {
  groupMoments,
  notebookMoments,
  periodLabel,
  periodStart,
  type Grouping,
} from "./lib/notebook";
import { EventRow, WritingRow } from "./notebook-records";
import { useJournalHeadlines } from "./use-journal-headlines";
import { JournalActivity } from "./journal-activity";
import s from "./notebook.module.css";

const Editor = dynamic(() =>
  import("@/features/events/event-journal").then(
    (module) => module.EventEditor,
  ),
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
  function onStorage(event: StorageEvent) {
    if (event.key === preference || event.key === null) update();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener("journal-grouping-change", update);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("journal-grouping-change", update);
  };
}
const count = (n: number, singular: string, plural = singular + "s") =>
  n + " " + (n === 1 ? singular : plural);
export type OpenDay = (
  day: string,
  opener: HTMLButtonElement,
  read: boolean,
) => void;

export function NotebookFeed({
  remoteHeadlines,
  pages,
  events = blankEvents,
  zone,
  today,
  onDay,
}: {
  remoteHeadlines: boolean;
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
  const { notificationScope } = useJournalState();
  const missingNotice = useRef("");
  const [eventFilter, setEventFilter] = useState<ReturnType<
    typeof eventOption
  > | null>(null);
  const [limit, setLimit] = useState(40);
  const head = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const headlines = useJournalHeadlines(canvas,remoteHeadlines);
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
  useEffect(() => {
    if (!linked || target !== -1) {
      missingNotice.current = "";
      return;
    }
    if (missingNotice.current === linked) return;
    missingNotice.current = linked;
    toast.info("The linked event could not be found in this journal.", {
      journalScope: notificationScope,
      heading: "Event unavailable",
      details: {
        paragraphs: [
          "This link may refer to a removed event or a different journal.",
        ],
        links: [{ label: "Open journal", href: "/journal" }],
      },
    });
  }, [linked, target, notificationScope]);
  const linkedMoment = target >= 0 ? moments[target] : undefined;
  const pinned = linkedMoment && !matching.slice(0,limit).includes(linkedMoment) ? linkedMoment : undefined;
  function showType(event: JournalEvent) {
    setEventFilter(eventOption(event));
    setLimit(40);
    head.current?.focus();
    head.current?.scrollIntoView({ block: "center" });
  }
  function editEvent(event: JournalEvent) {
    setSelection({ id: event.id, fields: event, original: event });
  }
  function start(source: EventFields["source"]) {
    setSelection({
      id: crypto.randomUUID(),
      fields: newEvent(toLocalInput(new Date(), zone), source),
    });
  }
  return (
    <div ref={canvas} className={s.canvas}>
      <header
        className={s.toolbar}
        ref={head}
        tabIndex={-1}
        aria-label="Journal controls"
      >
        <h2 className="sr-only">Journal entries</h2>
        <div
          className={s.createActions}
          role="group"
          aria-label="Create an entry"
        >
          <button
            type="button"
            className={s.launch}
            onClick={(e) => onDay(today, e.currentTarget, false)}
          >
            <span className={s.launchMark}>
              <PenLine aria-hidden />
            </span>
            <span>
              <strong>Write a journal entry</strong>
              <small>Open today’s page</small>
            </span>
            <ChevronRight className={s.launchArrow} aria-hidden />
          </button>
          <button
            type="button"
            className={s.launch}
            onClick={() => start("direct")}
          >
            <span className={s.launchMark}>
              <AudioLines aria-hidden />
            </span>
            <span>
              <strong>Log an event</strong>
              <small>Record a moment or bring in a note</small>
            </span>
            <ChevronRight className={s.launchArrow} aria-hidden />
          </button>
        </div>
      </header>
      {eventFilter && (
        <div className={s.filtered}>
          <span>
            <ListFilter size={14} aria-hidden="true" /> {eventFilter.name} ·{" "}
            {count(matching.length, "event")}
          </span>
          <button
            className={s.utility}
            onClick={() => {
              setEventFilter(null);
              head.current?.focus({ preventScroll: true });
            }}
          >
            Show all entries
          </button>
        </div>
      )}
      {pinned?.kind === "event" && (
        <section aria-label="Referenced event" className={s.pinned}>
          <h3>Referenced event</h3>
          <EventRow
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
          <div>
            <h3>No entries yet</h3>
            <p>Write a note or log an event to start your journal.</p>
          </div>
        </section>
      )}
      {groups.length > 0 && (
        <div className={s.groupPlacement}>
          <ToggleGroup<Grouping>
            className={s.groupSwitch}
            aria-label="Group journal by"
            value={[by]}
            onValueChange={([next]) => {
              if (!next) return;
              try {
                localStorage.setItem(preference, next);
                setSessionGrouping(null);
                window.dispatchEvent(new Event("journal-grouping-change"));
              } catch {
                setSessionGrouping(next);
              }
            }}
          >
            <ToggleGroupItem value="week">Week</ToggleGroupItem>
            <ToggleGroupItem value="month">Month</ToggleGroupItem>
          </ToggleGroup>
        </div>
      )}
      {groups.map(([key, items]) => {
        const label = periodLabel(key, by);
        const partial =
          items.at(-1) === matching[limit - 1] &&
          limit < matching.length &&
          periodStart(matching[limit].day, by) === key;
        return (
          <section className={s.period} key={key} aria-label={label}>
            <header className={s.periodHead}>
              <h3 className="intake-card-time">{label}</h3>
              <span className="sr-only">
                {count(items.length, "entry", "entries")}
                {partial && " shown"}
              </span>
            </header>
            {items.map((item) =>
              item.kind === "event" ? (
                <EventRow
                  key={item.key}
                  event={item.event}
                  linked={linked === item.event.id}
                  edit={() => editEvent(item.event)}
                  showSimilar={() => showType(item.event)}
                />
              ) : (
                <WritingRow
                  key={item.key}
                  page={item.page}
                  headline={
                    headlines[item.day]?.revision ===
                    item.page.checkIn.updatedAt
                      ? headlines[item.day].title
                      : undefined
                  }
                  onDay={onDay}
                />
              ),
            )}
          </section>
        );
      })}
      {limit < matching.length && (
        <button className={s.utility} onClick={() => setLimit(limit + 40)}>
          Show older entries <ChevronDown size={16} />
        </button>
      )}
      <div className={s.divider} role="separator" />
      <JournalActivity
        pages={pages}
        moments={moments}
        today={today}
        onDay={onDay}
        backToEntries={() => {
          head.current?.focus({ preventScroll: true });
          head.current?.scrollIntoView({ block: "start" });
        }}
      />
      {selection && (
        <Editor
          key={selection.id}
          selection={selection}
          timezone={zone}
          close={() => setSelection(null)}
          saved={() => setSelection(null)}
        />
      )}
    </div>
  );
}
