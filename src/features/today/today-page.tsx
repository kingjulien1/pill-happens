"use client";

import dynamic from "next/dynamic";
import { useJournal } from "@/providers/journal-provider";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import { intakeLaunchFace } from "@/lib/design/today-control-paint";
import {
  countOpioidPills,
  countPills,
  countStimulantPills,
} from "@/features/intakes/lib/pill-counts";
import { IntakeAction } from "@/features/intakes/intake-action";
import { dayIntakes, dayKey } from "@/lib/domain";
import { CheckInTimeline } from "./day-timeline";
import { freshIntakeDialog } from "@/features/intakes/lib/intake-form-draft";
import { LogIntakeDialog } from "@/features/intakes/form/intake-entry-dialogs";

const TodayHorizons = dynamic(() => import("@/components/layout/today-horizons"), { ssr: false });

export function TodayPage() {
  const { data, now } = useJournal();
  const { dialog, openDialog, closeDialog } = useJournalWorkspace();
  const open = dialog?.kind === "intake-new";
  if (!data || !now) return null;
  const today = dayKey(now, data.settings.timezone);
  const todayEntries = dayIntakes(data, today);
  const pillCounts = countPills(todayEntries, data.medications);
  const openLog = () => openDialog(freshIntakeDialog());
  return (
    <div
      className="flex flex-1 flex-col"
      data-today-layout
      data-empty-day={!todayEntries.length || undefined}
    >
      <TodayHorizons empty={!todayEntries.length} />
      <h1 className="sr-only">Daily Log</h1>
      <CheckInTimeline
        todayView
        data={data}
        day={today}
        now={now}
        onLog={openLog}
        className="flex-1"
      />
      {todayEntries.length > 0 && (
        <IntakeAction
          onClick={openLog}
          face={intakeLaunchFace(data.medications)}
          todayCount={todayEntries.length}
          pillCounts={pillCounts}
          opioidCount={countOpioidPills(todayEntries, data.medications)}
          stimulantCount={countStimulantPills(todayEntries, data.medications)}
        />
      )}
      <LogIntakeDialog
        open={open}
        reminderId={open ? dialog.id : undefined}
        draftSlot={open ? dialog.draftSlot : undefined}
        day={open && dialog.id && dialog.day ? dialog.day : today}
        onClose={() => {
          if (dialog?.kind === "intake-new") closeDialog(dialog);
        }}
      />
    </div>
  );
}
