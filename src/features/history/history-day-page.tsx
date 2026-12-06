"use client";

import Link from "next/link";
import { ActionIcon } from "@/components/icons/action-icon";
import { useJournal } from "@/providers/journal-provider";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import { HistoryDayHeading } from "./history-heading";
import historyStyles from "./history-heading.module.css";
import { Button } from "@/components/ui/button";
import { dayIntakes, dayKey, shiftDayKey } from "@/lib/domain";
import { CheckInTimeline } from "@/features/today/day-timeline";
import { LogIntakeDialog } from "@/features/intakes/form/intake-entry-dialogs";

export function DayPage({ day }: { day: string }) {
  const { data, now } = useJournal();
  const { dialog, openDialog, closeDialog } = useJournalWorkspace();
  const open = dialog?.kind === "intake-new" && dialog.day === day;
  if (!data || !now) return null;
  const today = dayKey(now, data.settings.timezone);
  const isFuture = day > today;
  const entries = dayIntakes(data, day);
  const medicationCount = new Set(entries.map((entry) => entry.medicationId))
    .size;
  return (
    <>
      <HistoryDayHeading
        day={day}
        intakeCount={entries.length}
        medicationCount={medicationCount}
      />
      <div className="mb-6">
        <CheckInTimeline
          data={data}
          day={day}
          now={now}
          onLog={
            isFuture ? undefined : () => openDialog({ kind: "intake-new", day })
          }
        />
      </div>
      <nav
        className={historyStyles.dayNavigation}
        aria-label="Daily log navigation"
      >
        <Button
          navigation
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href={`/history/${shiftDayKey(day, -1)}`} />}
          className={`${historyStyles.dayPrevious} h-auto`}
        >
          <ActionIcon name="back" className="size-4" />
          Previous day
        </Button>
        {!isFuture && (
          <Button
            variant="ghost"
            className={historyStyles.dayAdd}
            onClick={() => openDialog({ kind: "intake-new", day })}
          >
            <ActionIcon name="create" className="size-4.5" />
            Add missed intake
          </Button>
        )}
        {day < today && (
          <Button
            navigation
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href={`/history/${shiftDayKey(day, 1)}`} />}
            className={`${historyStyles.dayNext} h-auto`}
          >
            Next day
            <ActionIcon name="next" className="size-4" />
          </Button>
        )}
      </nav>
      <LogIntakeDialog
        open={open}
        day={day}
        reminderId={open ? dialog.id : undefined}
        historical
        onClose={() => {
          if (open) closeDialog(dialog ?? undefined);
        }}
      />
    </>
  );
}
