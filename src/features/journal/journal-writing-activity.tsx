"use client";

import { useId, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DailyCheckIn } from "@/features/check-ins/lib/daily-check-in";
import { formatDay, shiftDayKey } from "@/lib/domain";
import { reflectionStats } from "./lib/reflection-writing";
import { CheckInSection } from "@/components/dialogs/dialog-subsection";
import styles from "./journal-check-in.module.css";

const DAYS = 28;
const shortDate = (day: string) =>
  formatDay(day, { weekday: undefined, month: "short" });
const quantity = (n: number, unit: string) =>
  `${n.toLocaleString("en")} ${unit}${n === 1 ? "" : "s"}`;

export function JournalWritingActivity({
  day,
  pages,
  pageStats,
  isToday,
}: {
  day: string;
  pages: ReadonlyMap<string, DailyCheckIn>;
  pageStats: ReturnType<typeof reflectionStats>;
  isToday: boolean;
}) {
  const id = useId();
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const history = useMemo(
    () =>
      Array.from({ length: DAYS - 1 }, (_, index) => {
        const key = shiftDayKey(day, index - (DAYS - 1));
        const page = pages.get(key);
        return {
          day: key,
          stats: page ? reflectionStats(page.note) : undefined,
        };
      }),
    [day, pages],
  );
  const days = [...history, { day, stats: pageStats }];
  const counts = days.map((item) => item.stats?.words ?? 0);
  const peak = Math.max(...counts);
  const selectedIndex = days.findIndex((item) => item.day === selectedDay);
  const selected = days[selectedIndex];

  return (
    <CheckInSection
      caption="Writing in motion"
      context="Last 28 days"
      description="Each bar counts the words on one day’s page, including this page’s draft. Select a day to see what you wrote."
    >
      <div className={styles.panel}>
        <div className={styles.metrics}>
          <div>
            <strong>
              {(
                pages.size + (!pages.has(day) && pageStats.words > 0 ? 1 : 0)
              ).toLocaleString("en")}
            </strong>
            <span>pages all time</span>
          </div>
          <div>
            <strong>{counts.filter((words) => words > 0).length}/28</strong>
            <span>days written</span>
          </div>
          <div>
            <strong>{pageStats.words.toLocaleString("en")}</strong>
            <span>{isToday ? "words today" : "words on this day"}</span>
          </div>
        </div>
        <fieldset className={styles.chart}>
          <legend className="sr-only">
            Daily journal word counts for the last 28 days
          </legend>
          <div className={styles.chartHeading}>
            <strong>Words per day</strong>
            <span>
              {counts
                .reduce((sum, words) => sum + words, 0)
                .toLocaleString("en")}{" "}
              in 28 days
            </span>
          </div>
          <div className={styles.chartScale} aria-hidden="true">
            <span>{peak > 0 && peak.toLocaleString("en")}</span>
            <span>0</span>
          </div>
          <div className={styles.plot}>
            {days.map((item, index) => {
              const words = counts[index];
              const label = `${formatDay(item.day)} · ${quantity(words, "word")}`;
              return (
                <label key={item.day} className={styles.barSlot} title={label}>
                  <input
                    type="radio"
                    name={id}
                    value={item.day}
                    aria-label={label}
                    aria-controls={`${id}-detail`}
                    checked={selectedDay === item.day}
                    onChange={() => setSelectedDay(item.day)}
                  />
                  <span
                    className={styles.bar}
                    aria-hidden="true"
                    data-empty={!words || undefined}
                    style={{ height: peak ? `${(words / peak) * 100}%` : 0 }}
                  />
                </label>
              );
            })}
          </div>
          <div className={styles.chartDates} aria-hidden="true">
            <span>{shortDate(days[0].day)}</span>
            <span>{shortDate(days[13].day)}</span>
            <span>{isToday ? "Today" : shortDate(day)}</span>
          </div>
        </fieldset>
        <div id={`${id}-detail`}>
          {selected && (
            <div className={styles.dayDetail}>
              <div
                className={styles.dayCopy}
                aria-live="polite"
                aria-atomic="true"
              >
                <strong>
                  {formatDay(selected.day, {
                    weekday: "short",
                    month: "short",
                  })}
                </strong>
                <span>
                  {quantity(selected.stats?.words ?? 0, "word")}
                  {!!selected.stats?.words &&
                    ` · ${quantity(selected.stats.paragraphs, "paragraph")}`}
                </span>
              </div>
              <div className={styles.dayNav}>
                <button
                  type="button"
                  aria-label="Previous day"
                  disabled={selectedIndex === 0}
                  onClick={() => setSelectedDay(days[selectedIndex - 1].day)}
                >
                  <ChevronLeft aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next day"
                  disabled={selectedIndex === DAYS - 1}
                  onClick={() => setSelectedDay(days[selectedIndex + 1].day)}
                >
                  <ChevronRight aria-hidden="true" />
                </button>
              </div>
              <p key={selected.day} className={styles.dayExcerpt}>
                {selected.stats?.excerpt || "No words recorded for this day."}
              </p>
            </div>
          )}
        </div>
      </div>
    </CheckInSection>
  );
}
