"use client";

import { useCallback, useId, useMemo } from "react";
import { BedDouble, Moon } from "lucide-react";
import {
  getCheckInCardProgress,
  getCheckInCardHint,
} from "./lib/check-in-card-progress";
import { useJournalState } from "@/providers/journal-provider";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import type { WorkspaceSnapshot } from "@/lib/journal-drafts";
import { recordedSleepMinutes } from "@/lib/daily-derived-values";
import { shallowEqual } from "@/lib/external-store-selector";
import { ThemedDialog } from "@/components/dialogs/themed-dialog";
import dynamic from "next/dynamic";
import {
  dailyJournalForDay,
  dailyJournalDraftKey,
  isDailyWritingDraft,
} from "@/features/journal/lib/daily-journal";
import {
  checkInForDay,
  type DailyCheckIn,
  type DailyCheckInPeriod,
} from "./lib/daily-check-in";
import { checkInSubheading, checkInHeading } from "./lib/check-in-headings";
import {
  checkInDefaults,
  checkInDraftKey,
  hasCheckInDraftChanges,
  isCheckInDraft,
} from "./lib/check-in-draft";
import {
  isCheckInOpenedTimestamp,
  getCheckInLoggedTime,
  getCheckInUpdatedTime,
} from "./lib/check-in-logged-time";
import { validClock } from "@/features/today/lib/day-clock-averages";
import { MorningAlarm, MorningCardReadings } from "./morning-card-readings";
import { SleepScoreRing } from "./sleep-score-ring";
import { getMorningSleepSummary, recordedSleepOnset } from "./sleep/lib/morning-sleep";
import { cardSleepReadings } from "./lib/check-in-card-metric";
import styles from "./daily-check-in.module.css";

const CheckInForm = dynamic(() =>
  import("./check-in-form").then((module) => module.CheckInForm),
);

type CheckInProps = {
  day: string;
  checkIn?: DailyCheckIn;
  morningRecord?: DailyCheckIn;
  wakeUp: string;
  sleepMinutes: number | null;
  averageMinutes: number | null;
  variant: "prompt" | "saved";
  period?: DailyCheckInPeriod;
  intakeSpacing?: "before" | "after";
};

export function DailyCheckInSection({
  day,
  checkIn,
  variant,
  wakeUp,
  morningRecord,
  sleepMinutes,
  averageMinutes,
  period = "evening",
  intakeSpacing,
}: CheckInProps) {
  const { data, busy } = useJournalState();
  const workspace = useJournalWorkspace();
  const morning = period === "morning";
  const title = `${morning ? "Morning" : "Evening"} Check-In`;
  const currentCheckIn = checkInForDay(data?.dailyCheckIns, day, period);
  // The current variant owns the portal, including a restored earlier-day dialog.
  const ownsDialog = variant === (currentCheckIn ? "saved" : "prompt");
  const remembered =
    workspace.dialog?.kind === "check-in" &&
    (workspace.dialog.period ?? "evening") === period
      ? workspace.dialog
      : null;
  const targetDay = remembered?.day ?? day;
  const editing = checkInForDay(data?.dailyCheckIns, targetDay, period);
  const open = ownsDialog && Boolean(remembered);
  const saved = variant === "saved" && Boolean(checkIn);
  const timeZone = data?.settings.timezone ?? "";
  const previewId = useId();
  const journal = useMemo(
    () => dailyJournalForDay(data?.dailyCheckIns, day),
    [data?.dailyCheckIns, day],
  );
  const selectCardDraft = useCallback(
    (snapshot: WorkspaceSnapshot) => ({
      draft: snapshot.drafts[checkInDraftKey(day, period)],
      morningDraft: snapshot.drafts[checkInDraftKey(day, "morning")]?.value,
      writing: snapshot.drafts[dailyJournalDraftKey(day)],
      status: snapshot.status,
    }),
    [day, period],
  );
  const snapshot = useWorkspaceSnapshot(
    workspace.store,
    selectCardDraft,
    shallowEqual,
  );
  const writingDraft = isDailyWritingDraft(snapshot.writing?.value)
    ? snapshot.writing.value
    : undefined;
  const formDraft = isCheckInDraft(snapshot.draft?.value)
    ? snapshot.draft.value
    : undefined;
  const storedDraft =
    formDraft || writingDraft
      ? {
          ...(formDraft ?? checkInDefaults(currentCheckIn, period)),
          note:
            writingDraft?.note ??
            (formDraft && !formDraft.dailyWriting
              ? formDraft.note
              : (journal?.note ?? "")),
          dailyWriting: undefined,
        }
      : undefined;
  const baseline = currentCheckIn
    ? { ...currentCheckIn, note: journal?.note ?? "" }
    : undefined;
  const formChanged = hasCheckInDraftChanges(formDraft, currentCheckIn, period);
  const writingChanged = Boolean(
    writingDraft && writingDraft.note !== (journal?.note ?? ""),
  );
  const hasChanges = formChanged || writingChanged;
  const draftTime = Math.max(
    formChanged ? (snapshot.draft?.updatedAt ?? 0) : 0,
    writingChanged ? (snapshot.writing?.updatedAt ?? 0) : 0,
  );
  const savedDraft =
    snapshot.status === "saved" && isCheckInOpenedTimestamp(draftTime)
      ? getCheckInLoggedTime(new Date(draftTime).toISOString(), timeZone)
      : null;
  const progress = getCheckInCardProgress({
    period,
    checkIn: baseline,
    draft: storedDraft,
  });
  const hint = getCheckInCardHint(period, progress);
  const stamp = savedDraft ?? getCheckInUpdatedTime(currentCheckIn, timeZone);
  const stampLabel = savedDraft
    ? `Draft saved at ${savedDraft.time}`
    : (stamp?.label ?? `Wake-up time · ${wakeUp}`);
  const draftReadings = useMemo(() => {
    const draft = snapshot.morningDraft;
    return snapshot.status === "saved" &&
      isCheckInDraft(draft) &&
      hasCheckInDraftChanges(draft, morningRecord, "morning")
      ? cardSleepReadings(morningRecord, draft)
      : null;
  }, [snapshot.morningDraft, snapshot.status, morningRecord]);
  const score = draftReadings
    ? draftReadings.score
    : morningRecord?.morningSleep?.reportScore;
  const morningSleep = morningRecord?.morningSleep;
  const reportedWake = draftReadings ? draftReadings.wake : morningSleep?.gotUp;
  const onset = draftReadings ? draftReadings.onset : recordedSleepOnset(morningSleep);
  const efficiency = draftReadings ? draftReadings.efficiency : getMorningSleepSummary(morningSleep).sleepEfficiency;
  const savedBedtime = morning ? morningRecord?.morningSleep?.lightsOut : currentCheckIn?.bedtime;
  const draftBedtime = morning ? formDraft?.morningSleep?.lightsOut : formDraft?.bedtime;
  // A cleared field stays empty. An unfinished edit can still show the last valid clock.
  const bedtime = snapshot.status === "saved" && (draftBedtime === "" || validClock(draftBedtime))
    ? draftBedtime
    : savedBedtime;
  const bedtimeLabel = "Planned bedtime";
  // A note-only Morning draft must not hide sleep stored in a legacy Evening record.
  const nightMinutes = draftReadings
    ? (draftReadings.minutes ??
      (recordedSleepMinutes(morningRecord) === null ? sleepMinutes : null))
    : sleepMinutes;
  const duration = nightMinutes ?? averageMinutes;
  const estimated = nightMinutes === null && averageMinutes !== null;
  const durationLabel =
    duration === null
      ? "No sleep duration recorded"
      : estimated
        ? "Average sleep over the previous four weeks"
        : draftReadings?.minutes != null
          ? "Sleep in saved morning draft"
          : "Recorded sleep";
  const secondary = hasChanges
    ? `Resume draft · ${progress.completion.completedCount}/${progress.completion.totalCount} sections`
    : hint;
  const openCheckIn = () =>
    workspace.openDialog({ kind: "check-in", day, period });
  const closeCheckIn = () =>
    workspace.closeDialog({ kind: "check-in", day: targetDay, period });
  const returnToCard = () =>
    Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        "[data-check-in-day] [data-check-in-card]",
      ),
    ).find(
      (element) =>
        element
          .closest("[data-check-in-day]")
          ?.getAttribute("data-check-in-day") === targetDay &&
        element
          .closest("[data-check-in-period]")
          ?.getAttribute("data-check-in-period") === period &&
        !element.closest("[hidden]") &&
        element.getClientRects().length > 0,
    ) ?? null;

  const intakeSpacer = (
    <div
      className={styles.intakeSpacer}
      data-check-in-spacer={intakeSpacing}
      aria-hidden="true"
    />
  );

  return (
    <section
      className={styles.section}
      aria-label={saved ? `Your ${title}` : title}
      data-card-entry
      data-daily-check-in={saved ? "saved" : "prompt"}
      data-check-in-day={day}
      data-check-in-period={period}
    >
      {intakeSpacing === "before" && intakeSpacer}
      <button
        type="button"
        className={styles.timelineCard}
        data-check-in-card
        data-check-in-dialog-open={open && targetDay === day}
        data-filled={saved}
        aria-label={`${saved ? "Edit" : "Open"} ${title}`}
        aria-describedby={previewId}
        aria-haspopup="dialog"
        disabled={busy}
        onClick={openCheckIn}
      >
        <span className="intake-card-content">
          <span className="intake-card-focus" aria-hidden="true">
            <span className={`intake-card-mark ${styles.periodIcon}`}>
              {morning ? <MorningAlarm /> : <Moon />}
            </span>
          </span>
          {morning ? (
            <MorningCardReadings
              id={previewId}
              wake={validClock(reportedWake) ? reportedWake : wakeUp}
              bedtime={onset || bedtime}
              bedtimeLabel={onset ? "Fell asleep" : "Lights out"}
              efficiency={efficiency}
              score={score}
              duration={duration}
              estimated={estimated}
              durationLabel={durationLabel}
            />
          ) : (
            <span className={styles.cardReadings} id={previewId}>
              <time className="intake-card-time" dateTime={stamp?.dateTime ?? wakeUp} title={stampLabel} aria-label={stampLabel}>
                {stamp?.time ?? wakeUp}
              </time>
              <strong className={styles.cardTitle} data-check-in-title>{title}</strong>
              <span className={styles.bedtime} title={bedtime ? `${bedtimeLabel} · ${bedtime}` : `No ${bedtimeLabel.toLowerCase()} recorded`}>
                <BedDouble aria-hidden="true" />
                <span className="sr-only">{bedtimeLabel} </span>
                {bedtime ? <time dateTime={bedtime}>{bedtime}</time> : "—"}
              </span>
              <span className={styles.nightStat} data-estimated={estimated || undefined} title={`${durationLabel} · ${secondary}`}>
                {duration === null ? secondary : (
                  <>
                    {Math.floor(duration / 60)}h {duration % 60}m {estimated ? "avg sleep" : "sleep"}
                    {hasChanges && " · Draft"}
                  </>
                )}
              </span>
              <SleepScoreRing score={score} />
            </span>
          )}
        </span>
      </button>
      {intakeSpacing === "after" && intakeSpacer}
      <ThemedDialog
        showFooterNavigation={false}
        open={open}
        onOpenChange={(next) => {
          if (!busy) {
            if (next)
              workspace.openDialog({
                kind: "check-in",
                day: targetDay,
                period,
              });
            else closeCheckIn();
          }
        }}
        scrollKey={checkInDraftKey(targetDay, period)}
        returnFocus={returnToCard}
        paletteClassName={styles.checkInDialog}
        headerVariant="check-in"
        title={checkInHeading(targetDay, period)}
        context={checkInSubheading(targetDay, period)}
        description={
          morning
            ? "Pair last night’s sleep with how you feel this morning. One reading or rating is enough to save. You can return to this day when the fog clears."
            : "Choose the feelings that stayed with you, rate the effort today took, or leave yourself one thing worth repeating. One detail is enough to save."
        }
      >
        {open && (
          <CheckInForm
            key={checkInDraftKey(targetDay, period)}
            day={targetDay}
            period={period}
            checkIn={editing}
            onSaved={closeCheckIn}
          />
        )}
      </ThemedDialog>
    </section>
  );
}
