"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesColumn,
  ChevronRight,
  Shuffle,
} from "lucide-react";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { formatDay, shiftDayKey } from "@/lib/domain";
import { eventOption } from "@/features/events/event-catalog";
import type { JournalLibraryEntry } from "./lib/journal-library";
import { type Moment, periodStart } from "./lib/notebook";
import type { OpenDay } from "./notebook-feed";
import s from "./notebook.module.css";
import a from "./journal-activity.module.css";

const stamp = (day: string) =>
  formatDay(day, { weekday: undefined, month: "short", day: "numeric" });
const count = (n: number, label: string) =>
  n + " " + label + (n === 1 ? "" : "s");

function eightWeeks(moments: readonly Moment[], today: string) {
  const monday = periodStart(today, "week");
  const weeks = Array.from({ length: 8 }, (_, i) => ({
    start: shiftDayKey(monday, (i - 7) * 7),
    days: new Map<string, Moment[]>(),
    pages: 0,
    events: 0,
    words: 0,
    types: new Map<string, number>(),
  }));
  const byStart = new Map(weeks.map((w) => [w.start, w]));
  for (const item of moments) {
    if (item.day < weeks[0].start || item.day > today) continue;
    const week = byStart.get(periodStart(item.day, "week"));
    if (!week) continue;
    const day = week.days.get(item.day) ?? [];
    day.push(item);
    week.days.set(item.day, day);
    if (item.kind === "writing") {
      week.pages++;
      week.words += item.page.words;
    } else {
      week.events++;
      const type = eventOption(item.event).name;
      week.types.set(type, (week.types.get(type) ?? 0) + 1);
    }
  }
  return weeks;
}

export function JournalActivity({
  pages,
  moments,
  today,
  onDay,
  backToEntries,
}: {
  pages: JournalLibraryEntry[];
  moments: readonly Moment[];
  today: string;
  onDay: OpenDay;
  backToEntries: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(7);
  const [chosen, setChosen] = useState<string | null>(null);
  const [pickedDay, setPickedDay] = useState(today);
  const opener = useRef<HTMLButtonElement>(null);
  const weeks = useMemo(() => eightWeeks(moments, today), [moments, today]);
  const week = weeks[index],
    peak = Math.max(1, ...weeks.map((w) => w.pages + w.events));
  const day = chosen ?? [...week.days.keys()].sort().at(-1) ?? week.start;
  const items = week.days.get(day) ?? [];
  const topTypes = [...week.types]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3);
  const allWords = useMemo(
    () => pages.reduce((n, p) => n + p.words, 0),
    [pages],
  );
  function openDay(target: string, read: boolean) {
    if (!opener.current) return;
    setOpen(false);
    onDay(target, opener.current, read);
  }
  return (
    <footer className={s.activity}>
      <button
        ref={opener}
        type="button"
        className={s.activitySummary}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <ChartNoAxesColumn aria-hidden size={21} />
        <span>
          <strong>Journal activity</strong>
          <small>
            {allWords.toLocaleString()} words ·{" "}
            {count(moments.length - pages.length, "event")}
          </small>
        </span>
        <span className={s.spark} aria-hidden>
          {weeks.map((w) => (
            <i
              key={w.start}
              style={{
                height: Math.max(5, ((w.pages + w.events) / peak) * 100) + "%",
              }}
            />
          ))}
        </span>
        <ChevronRight size={17} aria-hidden />
      </button>
      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        returnFocus={opener}
        title="Journal activity"
        context="Last eight weeks"
        contextDetail={stamp(weeks[0].start) + " – " + stamp(today)}
        headerVariant="intake"
        showFooterNavigation={false}
      >
        <div className={a.report}>
          <section aria-label="Activity by week" className={a.weeks}>
            <div className={a.legend}>
              <h3>Eight weeks at a glance</h3>
              <span>
                <i /> Writing <b /> Events
              </span>
            </div>
            <div className={a.bars}>
              {weeks.map((w, i) => (
                <button
                  type="button"
                  key={w.start}
                  aria-pressed={i === index}
                  aria-label={`Week of ${stamp(w.start)}, ${count(w.pages, "page")}, ${count(w.events, "event")}`}
                  onClick={() => {
                    setIndex(i);
                    setChosen(null);
                  }}
                >
                  <span className={a.column}>
                    <i style={{ height: (w.pages / peak) * 100 + "%" }} />
                    <b style={{ height: (w.events / peak) * 100 + "%" }} />
                  </span>
                  <small>{new Date(w.start + "T12:00Z").getUTCDate()}</small>
                </button>
              ))}
            </div>
            <div className={a.axis}>
              <span>{stamp(weeks[0].start)}</span>
              <span>This week</span>
            </div>
          </section>
          <section className={a.week} aria-label="Selected week">
            <div className={a.legend}>
              <h3>
                {stamp(week.start)} –{" "}
                {stamp(
                  week.start === weeks[7].start
                    ? today
                    : shiftDayKey(week.start, 6),
                )}
              </h3>
              <small>{count(week.days.size, "active day")}</small>
            </div>
            <dl className={a.totals}>
              {[
                [week.words.toLocaleString(), "Words"],
                [week.pages, "Pages"],
                [week.events, "Events"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className={a.days} aria-label="Select a tracking day">
              {Array.from({ length: 7 }, (_, i) => {
                const date = shiftDayKey(week.start, i),
                  n = week.days.get(date)?.length ?? 0;
                return (
                  <button
                    type="button"
                    key={date}
                    disabled={date > today}
                    aria-pressed={date === day}
                    aria-label={stamp(date) + ", " + count(n, "record")}
                    onClick={() => setChosen(date)}
                  >
                    <small>{["M", "T", "W", "T", "F", "S", "S"][i]}</small>
                    <b>{Number(date.slice(-2))}</b>
                    <i data-recorded={n > 0} />
                  </button>
                );
              })}
            </div>
            <div className={a.dayList}>
              <h4>{formatDay(day, { weekday: "long", month: "short" })}</h4>
              {items.length ? (
                items.map((item) =>
                  item.kind === "writing" ? (
                    <button
                      type="button"
                      key={item.key}
                      onClick={() => openDay(day, true)}
                    >
                      Journal page{" "}
                      <small>{count(item.page.words, "word")}</small>
                      <ArrowUpRight />
                    </button>
                  ) : (
                    <Link
                      key={item.key}
                      href={
                        "/journal?event=" + encodeURIComponent(item.event.id)
                      }
                      onClick={() => setOpen(false)}
                    >
                      {item.event.title || eventOption(item.event).name}
                      <small>{item.event.time}</small>
                      <ArrowUpRight />
                    </Link>
                  ),
                )
              ) : (
                <p>No writing or events recorded for this day.</p>
              )}
            </div>
            {!!topTypes.length && (
              <div className={a.types}>
                <h4>Events this week</h4>
                {topTypes.map(([name, n]) => (
                  <span key={name}>
                    {name} <b>×{n}</b>
                  </span>
                ))}
              </div>
            )}
          </section>
          <form
            className={a.jump}
            onSubmit={(e) => {
              e.preventDefault();
              openDay(pickedDay, false);
            }}
          >
            <label>
              <CalendarDays size={15} /> Write for another day
              <input
                type="date"
                required
                max={today}
                value={pickedDay}
                onChange={(e) => setPickedDay(e.target.value)}
              />
            </label>
            <button type="submit">
              Open day <ArrowUpRight size={15} />
            </button>
          </form>
          <div className={a.actions}>
            <button
              type="button"
              disabled={!pages.length}
              onClick={() =>
                openDay(
                  pages[Math.floor(Math.random() * pages.length)].day,
                  true,
                )
              }
            >
              <Shuffle /> Random page
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                backToEntries();
              }}
            >
              <ArrowUp /> Back to entries
            </button>
          </div>
        </div>
      </ResponsiveModal>
    </footer>
  );
}
