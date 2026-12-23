import { useMemo } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { formatDay } from "@/lib/domain";
import { adjacentMonth, journalMonth } from "./lib/journal-almanac";
import type { JournalLibraryEntry } from "./lib/journal-library";
import styles from "./journal-library-page.module.css";

export function JournalCalendar({
  month,
  today,
  writing,
  onMonthChange,
  onDay,
}: {
  month: string;
  today: string;
  writing: readonly JournalLibraryEntry[];
  onMonthChange: (month: string) => void;
  onDay: (day: string, opener: HTMLButtonElement, saved: boolean) => void;
}) {
  const calendar = useMemo(
    () => journalMonth(month, writing),
    [month, writing],
  );
  const currentMonth = today.slice(0, 7);
  const months = useMemo(
    () =>
      Array.from(
        new Set([
          month,
          currentMonth,
          ...writing.map((entry) => entry.day.slice(0, 7)),
        ]),
      )
        .sort()
        .reverse(),
    [writing, month, currentMonth],
  );
  const lastMonth = writing[0]?.day.slice(0, 7) ?? currentMonth;
  const lastAvailable = lastMonth > currentMonth ? lastMonth : currentMonth;
  return (
    <section
      className={styles.calendar}
      aria-labelledby="writing-calendar-title"
    >
      <header className={styles.monthHeader}>
        <div>
          <p>Writing calendar</p>
          <div className={styles.monthPicker}>
            <h2 id="writing-calendar-title">
              {formatDay(month + "-01", { weekday: undefined, day: undefined })}{" "}
              <span>{month.slice(0, 4)}</span>
            </h2>
            {months.length > 1 && (
              <>
                <ChevronDown size={15} aria-hidden="true" />
                <select
                  aria-label="Jump to month"
                  value={month}
                  onChange={(event) => onMonthChange(event.target.value)}
                >
                  {months.map((value) => (
                    <option key={value} value={value}>
                      {formatDay(value + "-01", {
                        weekday: undefined,
                        day: undefined,
                        year: "numeric",
                      })}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>
        <div className={styles.monthControls}>
          {month !== currentMonth && (
            <button
              type="button"
              onClick={() => onMonthChange(currentMonth)}
              aria-label="Return to current month"
              title="Current month"
            >
              <RotateCcw />
            </button>
          )}
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => onMonthChange(adjacentMonth(month, -1))}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={month >= lastAvailable}
            onClick={() => onMonthChange(adjacentMonth(month, 1))}
          >
            <ChevronRight />
          </button>
        </div>
      </header>
      <div className={styles.monthBody}>
        <div>
          <div className={styles.days}>
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => (
              <span key={day} aria-hidden="true">
                {day}
              </span>
            ))}
            {calendar.days.map(({ day, entry }, index) => {
              const action = entry ? "Read" : "Write";
              const label = formatDay(day, { year: "numeric" });
              return (
                <button
                  type="button"
                  key={day}
                  style={
                    index === 0
                      ? { gridColumnStart: calendar.offset + 1 }
                      : undefined
                  }
                  aria-label={
                    action +
                    " journal for " +
                    label +
                    (entry ? ", " + entry.words + " words" : "")
                  }
                  aria-current={day === today ? "date" : undefined}
                  disabled={!entry && day > today}
                  aria-haspopup="dialog"
                  data-written={entry ? "" : undefined}
                  onClick={(event) =>
                    onDay(day, event.currentTarget, Boolean(entry))
                  }
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
          <p className={styles.calendarHint}>
            <i aria-hidden="true" /> Read a marked day or choose an earlier
            blank day to write.
          </p>
        </div>
        <dl className={styles.stats}>
          <div>
            <dt>Writing days</dt>
            <dd>{calendar.writingDays}</dd>
          </div>
          <div>
            <dt>Words written</dt>
            <dd>{calendar.words.toLocaleString("en")}</dd>
          </div>
          <div>
            <dt>Longest run</dt>
            <dd>
              {calendar.longestRun}{" "}
              <small>{calendar.longestRun === 1 ? "day" : "days"}</small>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
