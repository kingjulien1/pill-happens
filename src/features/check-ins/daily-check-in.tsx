"use client";

import { useCallback, useId, useMemo } from "react";
import {
  BedDouble,
  Clapperboard,
  FlaskConical,
  BookOpen,
  BookOpenCheck,
  PencilLine,
  Sunset,
} from "lucide-react";
import { MedicationCardBase } from "@/features/medications/cards/medication-card-base";
import frameStyles from "@/features/medications/cards/card-frame.module.css";
import { CheckInCardBorder as SpecularCardBorder } from "./check-in-card-border";
import { SavedCheckInHeading } from "./saved-check-in-heading";
import {
  CHECK_IN_CARD_COLOR,
  CheckInCardArtwork,
  CheckInCardSurface,
} from "./check-in-card-artwork";
import { recordedSleepAverage } from "@/lib/daily-derived-values";
import { getCheckInCardMetric } from "./lib/check-in-card-metric";
import { getCheckInCardProgress } from "./lib/check-in-card-progress";
import { useJournalState, useDailyDerived } from "@/providers/journal-provider";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import type { WorkspaceSnapshot } from "@/lib/journal-drafts";
import { shallowEqual } from "@/lib/external-store-selector";
import { ThemedDialog } from "@/components/dialogs/themed-dialog";
import dynamic from "next/dynamic";
import { DailyMoodIndicators } from "./daily-mood-icon";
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
import { checkInDatePrefix, checkInHeading } from "./lib/check-in-headings";
import { formatDay } from "@/lib/domain";
import {
  checkInDefaults,
  checkInDraftKey,
  hasCheckInDraftChanges,
  isCheckInDraft,
} from "./lib/check-in-draft";
import {
  getCheckInCompletion,
  getCheckInCardFeedback,
  getMorningCheckInCompletion,
} from "./lib/check-in-completion";
import {
  getCheckInOpenedTime,
  getCheckInUpdatedTime,
} from "./lib/check-in-logged-time";
import { cn } from "@/lib/utils";
import styles from "./daily-check-in.module.css";

const CheckInForm = dynamic(() =>
  import("./check-in-form").then((module) => module.CheckInForm),
);

type CheckInProps = {
  day: string;
  checkIn?: DailyCheckIn;
  variant: "prompt" | "saved";
  period?: DailyCheckInPeriod;
  intakeSpacing?: "before" | "after";
};

export function DailyCheckInSection({
  day,
  checkIn,
  variant,
  period = "evening",
  intakeSpacing,
}: CheckInProps) {
  const { data, busy } = useJournalState();
  const derived = useDailyDerived(period === "morning");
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
  const logged = saved ? getCheckInUpdatedTime(checkIn, timeZone) : null;
  const previewId = useId();
  const journal = useMemo(
    () => dailyJournalForDay(data?.dailyCheckIns, day),
    [data?.dailyCheckIns, day],
  );
  const savedDetails =
    checkIn && journal ? { ...checkIn, note: journal.note } : checkIn;
  const completion = morning
    ? getMorningCheckInCompletion(saved ? savedDetails : undefined)
    : getCheckInCompletion(saved ? savedDetails : undefined);
  const selectCardDraft = useCallback(
    (snapshot: WorkspaceSnapshot) => ({
      draft: snapshot.drafts[checkInDraftKey(day, period)]?.value,
      writing: snapshot.drafts[dailyJournalDraftKey(day)]?.value,
      openedAt: snapshot.checkInOpenedAt[checkInDraftKey(day, period)],
      status: snapshot.status,
    }),
    [day, period],
  );
  const snapshot = useWorkspaceSnapshot(
    workspace.store,
    selectCardDraft,
    shallowEqual,
  );
  const writingDraft = isDailyWritingDraft(snapshot.writing)
    ? snapshot.writing
    : undefined;
  const formDraft = isCheckInDraft(snapshot.draft) ? snapshot.draft : undefined;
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
  const hasChanges =
    hasCheckInDraftChanges(formDraft, currentCheckIn, period) ||
    Boolean(writingDraft && writingDraft.note !== (journal?.note ?? ""));
  const progress = getCheckInCardProgress({
    period,
    checkIn: baseline,
    draft: storedDraft,
  });
  const hint = morning ? "Still here. Take stock." : "Survived? Leave notes.";
  const openedAt = snapshot.openedAt;
  const opened = getCheckInOpenedTime(openedAt, timeZone);
  // Dialog visibility and draft progress must never replace the card's artwork.
  const ownDialogOpen = open && targetDay === day;
  const metric = getCheckInCardMetric(
    period,
    currentCheckIn,
    hasChanges && isCheckInDraft(storedDraft) ? storedDraft : undefined,
    morning
      ? (derived?.sleepAverage ?? recordedSleepAverage(data?.dailyCheckIns))
      : undefined,
  );
  const StateIcon = hasChanges ? PencilLine : saved ? BookOpenCheck : BookOpen;
  const eveningMoods = morning
    ? undefined
    : (formDraft?.moods ?? currentCheckIn?.moods);
  const feelingsId = eveningMoods?.length ? `${previewId}-feelings` : undefined;
  const feedback = getCheckInCardFeedback({
    period,
    saved,
    completion,
    hasChanges,
    deviceSaved: snapshot.status === "saved",
  });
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
      <div className={styles.cardFrame}>
        <SpecularCardBorder desktop />
        <MedicationCardBase
          color={CHECK_IN_CARD_COLOR}
          background={<CheckInCardSurface period={period} />}
          decoration={<SpecularCardBorder />}
          icon={morning ? "sun" : "moon-star"}
          leadingArtwork={<CheckInCardArtwork period={period} day={day} />}
          className={cn(styles.card, frameStyles.checkInBands)}
          data-check-in-card
          data-check-in-dialog-open={ownDialogOpen}
          data-filled={saved}
          data-complete={saved && completion.complete}
          onClick={() => openCheckIn()}
          aria-label={
            saved
              ? `Edit ${title}. ${logged?.label ?? "Last update time unavailable"}.`
              : `Write ${title}`
          }
          aria-describedby={
            feelingsId ? `${feelingsId} ${previewId}` : previewId
          }
          aria-haspopup="dialog"
          disabled={busy}
        >
          <div className="medication-card-details intake-card-details">
            <SavedCheckInHeading
              period={period}
              openedAt={openedAt}
              createdAt={saved ? checkIn?.createdAt : undefined}
              updatedAt={saved ? checkIn?.updatedAt : undefined}
              timeZone={timeZone}
              trailing={
                eveningMoods?.length ? (
                  <DailyMoodIndicators
                    compact
                    id={feelingsId}
                    className={styles.summaryIcons}
                    moods={eveningMoods}
                  />
                ) : (
                  <span className={styles.summaryIcons} aria-hidden="true">
                    <span title={morning ? "Sleep duration" : "Last light"}>
                      {morning ? <BedDouble /> : <Sunset />}
                    </span>
                    <span title={morning ? feedback.label : "That’s a wrap"}>
                      {morning ? <StateIcon /> : <Clapperboard />}
                    </span>
                  </span>
                )
              }
            />
            <div
              className="medication-card-bottom intake-card-bottom"
              data-check-in-preview-row
              data-check-in-status={feedback.state}
            >
              <div className="intake-card-ingredient-group">
                <span
                  className={cn("intake-card-ingredient", styles.preview)}
                  data-check-in-completion-summary
                  title={hint}
                >
                  {hint}
                </span>
              </div>
              <span
                className={cn(
                  "intake-card-total",
                  "sample" in metric && metric.sample && styles.sampleMetric,
                )}
                data-sleep-sample={
                  ("sample" in metric && metric.sample) || undefined
                }
                aria-hidden="true"
                title={metric.description}
              >
                {"sample" in metric && metric.sample && (
                  <FlaskConical aria-hidden="true" />
                )}
                <span className="intake-card-total-value">
                  {metric.value || "\u200b"}
                </span>
                <span className="intake-card-total-unit">{metric.unit}</span>
              </span>
            </div>
          </div>
          <span id={previewId} className="sr-only">
            {metric.description} {feedback.description}
            {opened && ` ${opened.label}.`}
            {progress.visible &&
              ` ${progress.percent}% complete: ${progress.completion.completedCount} of ${progress.completion.totalCount} optional sections${hasChanges ? ", including your current edits" : ""}.`}
          </span>
        </MedicationCardBase>
      </div>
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
        context={
          <time dateTime={targetDay}>
            {checkInDatePrefix(targetDay, period)}{" "}
            {formatDay(targetDay, {
              weekday: "long",
              month: undefined,
              day: undefined,
            })}{" "}
            {morning ? "Morning" : "Evening"}
          </time>
        }
        contextDetail={formatDay(targetDay, {
          weekday: undefined,
          month: "long",
        })}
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
