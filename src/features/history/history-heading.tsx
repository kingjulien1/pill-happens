import { LibrarySummary } from "@/components/layout/library-summary";

import Link from "next/link";

import { formatDay } from "@/lib/domain";
import styles from "./history-heading.module.css";
import { Button } from "@/components/ui/button";

/** A single page opening, with coverage rather than a second list heading. */
export function HistoryHeading({
  days,
  logCount,
}: {
  days: readonly string[];
  logCount: number;
}) {
  const latest = days[0];
  const earliest = days.at(-1);
  const range = latest
    ? `${earliest ? formatDay(earliest, { year: "numeric" }) : ""}${earliest !== latest ? ` – ${formatDay(latest, { year: "numeric" })}` : ""}`
    : "No past days recorded yet";
  return <LibrarySummary title="Recorded days" value={days.length} detail={range} detailValue={`${logCount} intakes`} />;
}

/** A quiet date-led opening for one daily timeline, without repeating its cards. */
export function HistoryDayHeading({
  day,
  intakeCount,
  medicationCount,
}: {
  day: string;
  intakeCount: number;
  medicationCount: number;
}) {
  const weekday = formatDay(day, {
    weekday: "long",
    month: undefined,
    day: undefined,
  });
  const date = formatDay(day, {
    weekday: undefined,
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const context = `${intakeCount.toLocaleString("en")} ${intakeCount === 1 ? "intake" : "intakes"} · ${medicationCount.toLocaleString("en")} ${medicationCount === 1 ? "medication" : "medications"}`;
  return (
    <header className={styles.dayHeader} data-history-day-heading>
      <Button
        navigation
        variant="ghost"
        size="sm"
        nativeButton={false}
        render={<Link href="/history" />}
        className={`${styles.dayBack} h-auto`}
        data-history-day-back
      >
        Past Days
      </Button>
      <h1 className={styles.dayTitle} data-history-day-title>
        {weekday}
      </h1>
      <p className={styles.dayDate}>
        <time dateTime={day} data-history-day-date>
          {date}
        </time>
      </p>
      <p
        className={styles.dayCounts}
        title={context}
        data-history-day-context
        data-intake-count={intakeCount}
        data-medication-count={medicationCount}
      >
        {context}
      </p>
    </header>
  );
}
