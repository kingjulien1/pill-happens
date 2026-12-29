"use client";
import { useMemo, useState } from "react";
import { ArrowUp, CalendarDays, ChevronDown, Shuffle } from "lucide-react";
import { formatDay, shiftDayKey } from "@/lib/domain";
import type { JournalLibraryEntry } from "./lib/journal-library";
import { type Moment, periodStart } from "./lib/notebook";
import type { OpenDay } from "./notebook-feed";
import s from "./notebook.module.css";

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
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const date = pickedDay ?? today;
  const stats = useMemo(() => {
    const monday = periodStart(today, "week");
    const weeks = Array.from({ length: 8 }, (_, i) => ({
      day: shiftDayKey(monday, (i - 7) * 7),
      pages: 0,
      events: 0,
    }));
    const weeksByStart = new Map(weeks.map((w) => [w.day, w]));
    for (const item of moments) {
      if (item.day < weeks[0].day || item.day > today) continue;
      const bucket = weeksByStart.get(periodStart(item.day, "week"));
      if (bucket) bucket[item.kind === "writing" ? "pages" : "events"]++;
    }
    return {
      weeks,
      words: pages.reduce((total, page) => total + page.words, 0),
      events: moments.length - pages.length,
      peak: Math.max(1, ...weeks.map((w) => w.pages + w.events)),
    };
  }, [today, pages, moments]);
  return (
    <footer className={s.activity}>
      <details>
        <summary className={s.activitySummary}>
          <span>
            <strong>Journal activity</strong>
            <small>
              {stats.words.toLocaleString()}{" "}
              {stats.words === 1 ? "word" : "words"} · {stats.events}{" "}
              {stats.events === 1 ? "event" : "events"}
            </small>
          </span>
          <span className={s.spark} aria-hidden="true">
            {stats.weeks.map((w) => (
              <i
                key={w.day}
                style={{
                  height: ((w.pages + w.events) / stats.peak) * 100 + "%",
                }}
              />
            ))}
          </span>
          <ChevronDown size={15} className={s.chev} aria-hidden="true" />
        </summary>
        <div className={s.activityContent}>
          <figure className={s.activityChart}>
            <figcaption>
              Last eight weeks{" "}
              <span>
                <i />
                Pages <i />
                Events
              </span>
            </figcaption>
            <ol>
              {stats.weeks.map((w) => {
                const label = formatDay(w.day, {
                  weekday: undefined,
                  month: "short",
                });
                const summary = `Week of ${label}: ${w.pages} pages, ${w.events} events`;
                return (
                  <li key={w.day} title={summary}>
                    <span className="sr-only">{summary}</span>
                    <i style={{ height: (w.pages / stats.peak) * 100 + "%" }} />
                    <b
                      style={{ height: (w.events / stats.peak) * 100 + "%" }}
                    />
                  </li>
                );
              })}
            </ol>
            <div className={s.axis}>
              <span>
                {formatDay(stats.weeks[0].day, {
                  weekday: undefined,
                  month: "short",
                })}
              </span>
              <span>This week</span>
            </div>
          </figure>
          <div className={s.footerActions}>
            <button
              type="button"
              disabled={!pages.length}
              onClick={(e) =>
                onDay(
                  pages[Math.floor(Math.random() * pages.length)].day,
                  e.currentTarget,
                  true,
                )
              }
            >
              <Shuffle /> Random page
            </button>
            <button type="button" onClick={backToEntries}>
              <ArrowUp /> Back to entries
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
              <CalendarDays size={15} aria-hidden="true" />
              <span>Write for another day</span>
              <input
                type="date"
                required
                max={today}
                value={date}
                onChange={(e) => setPickedDay(e.target.value)}
              />
            </label>
            <button type="submit">Open day</button>
          </form>
        </div>
      </details>
    </footer>
  );
}
