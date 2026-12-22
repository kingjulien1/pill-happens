"use client";

import { useMemo } from "react";
import { ActionIcon } from "@/components/icons/action-icon";
import { useJournal } from "@/providers/journal-provider";
import { usePersistentDraft } from "@/providers/journal-drafts";
import { CollectionHeading } from "@/components/layout/library-summary";
import { HistoryHeading } from "./history-heading";
import { HistoryWeekGroup } from "./history-week-group";
import { groupHistoryWeeks, visibleHistoryWeeks } from "./lib/history-weeks";
import { Button } from "@/components/ui/button";
import { journalDays } from "@/features/check-ins/lib/daily-check-in";
import { dayKey, isValidDayKey } from "@/lib/domain";
import { EmptyState } from "@/components/layout/collection-empty-state";
import { JournalPreferences } from "@/features/journal/journal-preferences";

type HistoryView = { limit: number; expandedWeeks?: string[] };

function historyView(value: unknown): value is HistoryView {
  return Boolean(
    value &&
    typeof value === "object" &&
    "limit" in value &&
    typeof value.limit === "number" &&
    Number.isSafeInteger(value.limit) &&
    value.limit >= 20 &&
    (!("expandedWeeks" in value) ||
      (Array.isArray(value.expandedWeeks) &&
        value.expandedWeeks.length <= 1024 &&
        value.expandedWeeks.every(
          (week: unknown) => typeof week === "string" && isValidDayKey(week),
        ))),
  );
}

export function HistoryPage() {
  const { data, now } = useJournal();
  const history = usePersistentDraft<HistoryView>(
    "view:history",
    () => ({ limit: 20 }),
    historyView,
  );
  const limit = history.value.limit;
  const timezone = data?.settings.timezone;
  const today = now && timezone ? dayKey(now, timezone) : null;
  const intakes = data?.intakes;
  const checkIns = data?.dailyCheckIns;
  // Clock ticks within one tracking day reuse the grouped history and log count.
  const historySummary = useMemo(() => {
    if (!today || !intakes || !timezone) return null;
    const days = journalDays(intakes, checkIns, timezone).filter(day => day < today);
    const logCount = intakes.reduce((total, entry) => total + Number(dayKey(entry.takenAt, timezone) < today), 0);
    return { days, weeks: groupHistoryWeeks(days), logCount };
  }, [today, intakes, checkIns, timezone]);
  if (!data || !historySummary) return null;
  const { days, weeks, logCount } = historySummary;
  const visibleWeeks = visibleHistoryWeeks(weeks, limit);
  return (
    <>
      <HistoryHeading days={days} logCount={logCount} />
      <CollectionHeading title="Weekly history" detail={weeks.length ? `${weeks.length} recorded ${weeks.length === 1 ? "week" : "weeks"}` : "Grouped by week"} />
      {!days.length ? (
        <EmptyState icon="history" title="Your Story Starts Here.">
          Past days will appear here as you keep logging. Each new day begins at
          06:00.
        </EmptyState>
      ) : (
        <div
          className="space-y-5 [container-type:inline-size]"
          data-history-list
        >
          {visibleWeeks.map((week) => (
            <HistoryWeekGroup
              key={week.id}
              data={data}
              week={week}
              expanded={history.value.expandedWeeks?.includes(week.id) ?? false}
              onExpandedChange={(expanded) =>
                history.setValue((previous) => ({
                  ...previous,
                  expandedWeeks: expanded
                    ? [
                        ...(previous.expandedWeeks ?? []).filter(
                          (id) => id !== week.id,
                        ),
                        week.id,
                      ].slice(-1024)
                    : (previous.expandedWeeks ?? []).filter(
                        (id) => id !== week.id,
                      ),
                }))
              }
            />
          ))}
        </div>
      )}
      {weeks.length > visibleWeeks.length && (
        <Button
          variant="outline"
          onClick={() =>
            history.setValue((previous) => ({
              ...previous,
              limit: previous.limit + 20,
            }))
          }
          className="mt-5 h-12 w-full gap-2 rounded-2xl text-xs"
        >
          <ActionIcon name="loadMore" />
          Load more weeks
          <span className="text-muted-foreground">
            ({weeks.length - visibleWeeks.length} left)
          </span>
        </Button>
      )}
      <JournalPreferences />
    </>
  );
}
