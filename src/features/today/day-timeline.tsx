"use client";

import { usePathname } from "next/navigation";
import { newIntakeFormDraft } from "@/features/intakes/lib/intake-form-draft";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  StackViewStorageStatus,
  useJournalWorkspace,
} from "@/providers/journal-drafts";
import { IntakeReminders } from "@/features/intakes/timeline/intake-reminders";
import {
  medicationReminderSchedule,
  pendingIntakeReminders,
} from "@/features/intakes/lib/intake-reminders";
import { GoalCheckIn } from "@/features/goals/day-goals";
import { JournalCheckIn } from "@/features/journal/journal-check-in";
import { IntakeCardGroup } from "@/features/intakes/timeline/intake-card-group";
import { IntakeTimelineEntrance } from "@/features/intakes/timeline/intake-timeline-entrance";
import { IntakeStackControllerProvider } from "@/features/intakes/timeline/intake-stack-controller";
import { EmptyIntakeDay } from "./empty-intake-day";
import { DailyCheckInSection } from "@/features/check-ins/daily-check-in";
import { useDailyDerived } from "@/providers/journal-provider";
import { fourWeekClockAverages, validClock } from "./lib/day-clock-averages";
import { getDayBoundaryTimes } from "./lib/day-boundary-times";
import { DayTimeMarker } from "./day-time-marker";
import { cn } from "@/lib/utils";
import { groupIntakes } from "@/features/intakes/lib/intake-groups";
import { TimelineTimingRules } from "@/features/timing-rules/timing-status";
import {
  canCheckIn,
  checkInForDay,
} from "@/features/check-ins/lib/daily-check-in";
import {
  recordedSleepAverage,
  recordedSleepMinutes,
} from "@/lib/daily-derived-values";
import {
  dayIntakeCount,
  dayIntakes,
  dayKey,
  shiftDayKey,
  type AppData,
  type Intake,
} from "@/lib/domain";
import type { IntakeCardAction, IntakeReview } from "@/features/intakes/timeline/intake-card-menu";
import { EntryEditor } from "@/features/intakes/form/intake-entry-dialogs";

function IntakeTimeline({
  data,
  day,
  emptyState,
}: {
  data: AppData;
  day: string;
  emptyState: ReactNode;
}) {
  const { store, dialog, openDialog, closeDialog } = useJournalWorkspace();
  const historical = usePathname() !== "/";
  const [review, setReview] = useState<IntakeReview>();
  const intakeTarget = useRef<HTMLDivElement>(null);
  const editing =
    dialog?.kind === "intake-edit"
      ? data.intakes.find((entry) => entry.id === dialog.id)
      : undefined;
  const closeEditor = useCallback(() => {
    setReview(undefined);
    if (dialog?.kind === "intake-edit") closeDialog(dialog);
  }, [dialog, closeDialog]);
  useEffect(() => {
    const focusIntakes = () => {
      if (
        window.location.hash === "#logged-intakes" &&
        !document.querySelector(
          '[data-slot="dialog-content"][data-open], [data-slot="drawer-popup"][data-open]',
        )
      )
        intakeTarget.current?.focus({ preventScroll: true });
    };
    const frame = requestAnimationFrame(focusIntakes);
    window.addEventListener("hashchange", focusIntakes);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", focusIntakes);
    };
  }, [day]);
  const entries = dayIntakes(data, day);
  const groups = groupIntakes(entries);
  function chooseAction(entry: Intake, action?: IntakeCardAction) {
    if (action === "duplicate") {
      // Copy the recorded controls into a fresh slot. Its time and identity belong to the new intake.
      const copy = newIntakeFormDraft({
        medications: data.medications,
        initialDay: historical ? day : undefined,
        timezone: data.settings.timezone,
      });
      const draftSlot = copy.submissionId!;
      store.setDraft(`intake:new:${historical ? day : "today"}:${draftSlot}`, {
        ...copy,
        medicationId: entry.medicationId,
        quantity: String(entry.quantity),
        route: entry.route ?? "unspecified",
        clockMode: "automatic",
      });
      openDialog({ kind: "intake-new", draftSlot, ...(historical && { day }) });
      return;
    }
    setReview(action);
    openDialog({ kind: "intake-edit", id: entry.id });
  }
  return (
    <>
      <div
        id="logged-intakes"
        ref={intakeTarget}
        tabIndex={-1}
        role="region"
        aria-label="Logged intakes"
        className="scroll-mt-6 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        data-logged-intakes
      >
        {!groups.length ? (
          emptyState
        ) : (
          <IntakeStackControllerProvider key={day} day={day}>
            <TimelineTimingRules data={data}>
              <div className="intake-timeline">
                {groups.map((group) => (
                  <IntakeCardGroup
                    key={group.id}
                    group={group}
                    medications={data.medications}
                    day={day}
                    timeZone={data.settings.timezone}
                    onEdit={chooseAction}
                  />
                ))}
              </div>
            </TimelineTimingRules>
          </IntakeStackControllerProvider>
        )}
      </div>
      {entries.length > 1 && <StackViewStorageStatus />}
      {dialog?.kind === "intake-edit" && (
        <EntryEditor
          initialReview={review}
          key={dialog.id}
          entry={editing}
          close={closeEditor}
        />
      )}
    </>
  );
}

/** Sample check-in availability on each visit; preserve the day's reading order. */
export function CheckInTimeline({
  data,
  day,
  now,
  todayView = false,
  onLog,
  className,
}: {
  data: AppData;
  day: string;
  now: Date;
  todayView?: boolean;
  onLog?: () => void;
  className?: string;
}) {
  const timeZone = data.settings.timezone;
  const trackingDay = dayKey(now, timeZone);
  const [visit, setVisit] = useState(() => ({
    day,
    timeZone,
    trackingDay,
    at: new Date(),
  }));
  // New route/day/zone scopes resample without remounting an open editor.
  // The shared clock still owns the 06:00 reset and other live time displays.
  if (
    visit.day !== day ||
    visit.timeZone !== timeZone ||
    visit.trackingDay !== trackingDay
  ) {
    setVisit({ day, timeZone, trackingDay, at: now });
  }
  const current = day === trackingDay;
  const reminderSchedule = useMemo(
    () =>
      current
        ? medicationReminderSchedule(data.medications, day, timeZone)
        : [],
    [current, data.medications, day, timeZone],
  );
  const reminders = pendingIntakeReminders(data, day, now, reminderSchedule);
  const eveningReady = canCheckIn(day, visit.at, timeZone);
  const morningReady = canCheckIn(day, visit.at, timeZone, "morning");
  const hasIntakes = dayIntakeCount(data, day) > 0;
  const evening = checkInForDay(data.dailyCheckIns, day);
  const morning = checkInForDay(data.dailyCheckIns, day, "morning");
  const daily = useDailyDerived(current);
  const averages =
    daily?.day === day && daily.timezone === timeZone
      ? daily.clockAverages
      : fourWeekClockAverages(data.dailyCheckIns, day);
  const boundaries = getDayBoundaryTimes({ morning, evening, averages });
  // Anchor estimates to the displayed journal day so future nights never leak into history.
  const sleepMinutes =
    recordedSleepMinutes(morning) ?? recordedSleepMinutes(evening);
  const reportedBedtime = morning?.morningSleep?.lightsOut;
  const previousBedtime = validClock(reportedBedtime)
    ? undefined
    : checkInForDay(data.dailyCheckIns, shiftDayKey(day, -1))?.bedtime;
  const averageMinutes = useMemo(() => {
    const start = shiftDayKey(day, -28);
    const nights = data.dailyCheckIns?.filter(
      (entry) => entry.day >= start && entry.day < day,
    );
    return recordedSleepAverage(nights).minutes;
  }, [data.dailyCheckIns, day]);
  const eveningCard = (
    <div
      key="check-in-evening"
      hidden={!eveningReady}
      data-check-in-slot={current ? "current" : "past"}
      data-check-in-slot-period="evening"
      data-check-in-position="after"
    >
      <DailyCheckInSection
        wakeUp={boundaries.wakeUp.time}
        morningRecord={morning}
        sleepMinutes={sleepMinutes}
        averageMinutes={averageMinutes}
        day={day}
        checkIn={evening}
        variant={evening ? "saved" : "prompt"}
        intakeSpacing={hasIntakes || reminders.length ? "before" : undefined}
      />
    </div>
  );
  const morningCard = (
    <div
      key="check-in-morning"
      hidden={!morningReady}
      data-check-in-slot={current ? "current" : "past"}
      data-check-in-slot-period="morning"
      data-check-in-position="before"
    >
      <DailyCheckInSection
        wakeUp={boundaries.wakeUp.time}
        morningRecord={morning}
        sleepMinutes={sleepMinutes}
        averageMinutes={averageMinutes}
        day={day}
        period="morning"
        checkIn={morning}
        variant={morning ? "saved" : "prompt"}
        intakeSpacing="after"
      />
    </div>
  );
  const intakeSection = (
    <section
      key="intakes"
      aria-label={current ? "Today's entries" : "Day's entries"}
      data-daily-intake-list
    >
      <IntakeTimeline
        data={data}
        day={day}
        emptyState={
          !hasIntakes && (
            <EmptyIntakeDay
              today={todayView && current}
              day={day}
              onLog={onLog}
            />
          )
        }
      />
    </section>
  );
  return (
    <IntakeTimelineEntrance
      className={cn("flex min-w-0 flex-col gap-2", className)}
      data-check-in-timeline={current ? "current" : "past"}
    >
      <DayTimeMarker
        key="day-start-marker"
        position="start"
        boundary={boundaries.wakeUp}
        relatedClock={
          validClock(reportedBedtime) ? reportedBedtime : previousBedtime
        }
        relatedLabel={
          validClock(reportedBedtime)
            ? "Lights out"
            : "Previous evening’s planned bedtime"
        }
        sleepMinutes={sleepMinutes}
      />
      {day <= trackingDay && (
        <GoalCheckIn data={data} day={day} hideWhenEmpty={!current} />
      )}
      {morningCard}
      {intakeSection}
      <IntakeReminders reminders={reminders} day={day} />
      {eveningCard}
      {current && <JournalCheckIn data={data} day={day} />}
      <DayTimeMarker
        key="day-end-marker"
        position="end"
        boundary={boundaries.bedtime}
        relatedClock={morning?.morningSleep?.gotUp}
        relatedLabel="Saved wake-up time"
        sleepMinutes={sleepMinutes}
      />
    </IntakeTimelineEntrance>
  );
}
