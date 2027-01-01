"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { DailyCheckIn } from "@/features/check-ins/lib/daily-check-in";
import { formatDay, shiftDayKey } from "@/lib/domain";
import { reflectionStats } from "./lib/reflection-writing";
import { CheckInSection } from "@/components/dialogs/dialog-subsection";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import s from "./journal-desk.module.css";
const short = (day: string) =>
  formatDay(day, { weekday: undefined, month: "short" });
export function JournalWritingActivity({
  headingId,
  day,
  pages,
  pageStats,
  isToday,
}: {
  headingId: string;
  day: string;
  pages: ReadonlyMap<string, DailyCheckIn>;
  pageStats: ReturnType<typeof reflectionStats>;
  isToday: boolean;
}) {
  const [window, setWindow] = useState("28"),
    [picked, setPicked] = useState(day);
  const saved = useMemo(
    () =>
      Array.from({ length: 27 }, (_, i) => {
        const key = shiftDayKey(day, i - 27);
        const entry = pages.get(key);
        return {
          day: key,
          stats: entry ? reflectionStats(entry.note) : undefined,
        };
      }),
    [day, pages],
  );
  const days = [...saved, { day, stats: pageStats }].slice(-Number(window));
  const counts = days.map((d) => d.stats?.words ?? 0),
    peak = Math.max(...counts),
    total = counts.reduce((sum, n) => sum + n, 0),
    active = counts.filter(Boolean).length;
  const index = days.findIndex((d) => d.day === picked),
    selected = days[index < 0 ? days.length - 1 : index],
    selectedIndex = days.indexOf(selected);
  return (
    <CheckInSection
      headingId={headingId}
      caption="Writing in motion"
      detail={
        <span className={s.headerValue}>
          {short(days[0].day)} – {short(day)}
        </span>
      }
    >
      <div className={s.desk}>
        <div className={s.chartHead}>
          <span className={s.eyeline}>
            <ChartNoAxesColumn />
            Words per day
          </span>
          <ToggleGroup
            aria-label="Activity window"
            value={[window]}
            onValueChange={(v) => {
              if (v[0]) setWindow(v[0]);
            }}
            className={s.range}
          >
            {["7", "14", "28"].map((n) => (
              <ToggleGroupItem key={n} value={n} aria-label={n + " days"}>
                {n}d
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className={s.metrics}>
          {[
            [total, "words"],
            [active, "days written"],
            [active ? Math.round(total / active) : 0, "per writing day"],
          ].map(([n, label]) => (
            <div key={label}>
              <strong>{n.toLocaleString()}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <ToggleGroup
          aria-label="Choose a day to preview"
          className={s.plot}
          value={[selected.day]}
          onValueChange={(v) => {
            if (v[0]) setPicked(v[0]);
          }}
        >
          {days.map((d, i) => (
            <ToggleGroupItem
              key={d.day}
              value={d.day}
              aria-label={short(d.day) + ", " + counts[i] + " words"}
              title={short(d.day) + " · " + counts[i] + " words"}
            >
              <span
                aria-hidden
                style={{ height: peak ? (counts[i] / peak) * 100 + "%" : "0%" }}
              />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className={s.axis}>
          <span>{short(days[0].day)}</span>
          <span>{isToday ? "Today" : short(day)}</span>
        </div>
        <div className={s.dayDetail}>
          <div className={s.chartHead}>
            <strong>{formatDay(selected.day)}</strong>
            <div className={s.controls}>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Previous day"
                disabled={!selectedIndex}
                onClick={() => setPicked(days[selectedIndex - 1].day)}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Next day"
                disabled={selectedIndex === days.length - 1}
                onClick={() => setPicked(days[selectedIndex + 1].day)}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
          <p aria-live="polite">
            {selected.stats?.excerpt || "No writing recorded for this day."}
          </p>
          <div className={s.chartHead}>
            <small>
              {counts[selectedIndex]}{" "}
              {counts[selectedIndex] === 1 ? "word" : "words"} ·{" "}
              {selected.stats?.paragraphs ?? 0}{" "}
              {selected.stats?.paragraphs === 1 ? "paragraph" : "paragraphs"}
            </small>
            {selected.day !== day && pages.has(selected.day) && (
              <Button
                navigation
                nativeButton={false}
                render={<Link href={"/journal/" + selected.day} />}
                variant="ghost"
                size="sm"
              >
                Open {short(selected.day)} <ArrowUpRight />
              </Button>
            )}
          </div>
        </div>
        <p className={s.footnote}>
          Bars include this page’s current draft. The average counts only days
          with writing.
        </p>
      </div>
    </CheckInSection>
  );
}
