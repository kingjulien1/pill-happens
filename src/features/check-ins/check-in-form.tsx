"use client";

import { useId, useRef, useState } from "react";
import { toast } from "@/features/notifications/journal-toast";
import { checkInNotificationSnapshot } from "@/features/notifications/lib/notification-change-preview";
import { EmeraldCheckInAction } from "./check-in-action";
import { ActionIcon } from "@/components/icons/action-icon";
import { ArrowRight, LoaderCircle, Stamp } from "lucide-react";
import { DialogErrorPanel } from "@/components/dialogs/dialog-error-panel";
import { CheckInSkyline } from "./check-in-card-artwork";
import { useJournalState } from "@/providers/journal-provider";
import {
  useJournalWorkspace,
  usePersistentDraft,
} from "@/providers/journal-drafts";
import { DraftResetFooter } from "@/components/dialogs/draft-reset-footer";
import dynamic from "next/dynamic";
import { CheckInSection } from "@/components/dialogs/dialog-subsection";
import { GoalCheckIn } from "@/features/goals/day-goals";
import type { EveningEffortKey } from "./lib/check-in-rating";
import { EveningDayRatings } from "./evening-day-ratings";
import { SmallReminders } from "./small-reminders";
import {
  reminderItems,
  remindersCount,
  serializeReminders,
  type ReminderItem,
} from "./lib/check-in-reminders";
import { useDailyWriting } from "@/features/journal/use-daily-writing";
import { isDailyWritingDraft } from "@/features/journal/lib/daily-journal";
import { useReflectionSave } from "@/features/journal/use-reflection-save";
import {
  hasMorningSleepContent,
  parseMorningSleepDraft,
  isSleepReportDraft,
  sleepReportDraftKey,
} from "./sleep/lib/morning-sleep";
import {
  DAILY_MOODS,
  checkInForDay,
  type DailyCheckIn,
  type DailyCheckInPeriod,
} from "./lib/daily-check-in";
import { formatDay } from "@/lib/domain";
import {
  checkInDefaults,
  checkInDraftKey,
  isCheckInDraft,
  morningSleepForDraft,
  type CheckInDraft,
} from "./lib/check-in-draft";
import {
  checkInSubmissionDraftUnchanged,
  prepareCheckInSubmission,
} from "./lib/check-in-submit";
import styles from "./daily-check-in.module.css";

const DailyMoodPicker = dynamic(() =>
  import("./daily-mood-picker").then((module) => module.DailyMoodPicker),
);
const MorningSleepFields = dynamic(() =>
  import("./sleep/morning-sleep-fields").then(
    (module) => module.MorningSleepFields,
  ),
);

/** Owns the editable session, including its draft, submission and reset lifecycle. */
export function CheckInForm({
  day,
  period,
  checkIn,
  onSaved,
}: {
  day: string;
  period: DailyCheckInPeriod;
  checkIn?: DailyCheckIn;
  onSaved: () => void;
}) {
  const { data, mutate, busy } = useJournalState();
  const { store } = useJournalWorkspace();
  const [submitting, setSubmitting] = useState(false);
  const saveInFlight = useRef(false);
  const locked = busy || submitting;
  const morning = period === "morning";
  const id = useId();
  const draft = usePersistentDraft<CheckInDraft>(
    checkInDraftKey(day, period),
    () => ({
      ...checkInDefaults(checkIn, period),
      dailyWriting: true,
      note: "",
    }),
    isCheckInDraft,
  );
  const writing = useDailyWriting(day, data?.dailyCheckIns);
  const { note } = writing;
  const { moods, energy, stress, helped } = draft.value;
  // An older device draft may predate effort ratings already saved on the record.
  const mentalEffort =
    draft.value.mentalEffort === undefined
      ? checkIn?.mentalEffort
      : draft.value.mentalEffort;
  const physicalEffort =
    draft.value.physicalEffort === undefined
      ? checkIn?.physicalEffort
      : draft.value.physicalEffort;
  // Earlier Morning drafts had only the legacy hours field. Keep it recoverable.
  const morningSleep = morningSleepForDraft(draft.value, checkIn);
  const setField = <K extends keyof CheckInDraft>(
    key: K,
    value: CheckInDraft[K],
  ) => draft.setValue((current) => ({ ...current, [key]: value }));
  const [reviewingReset, setReviewingReset] = useState(false);
  const reflectionSave = useReflectionSave({
    day,
    period,
    note,
    checkIn: writing.page,
    baseUpdatedAt: writing.baseUpdatedAt,
    acknowledge: writing.acknowledge,
    disabled: locked || reviewingReset,
  });
  const setRating = (
    field: "energy" | "stress" | EveningEffortKey,
    value: number | null,
  ) =>
    draft.setValue((current) => ({
      ...current,
      [field]: value,
      ...(field === "energy" || field === "stress"
        ? { [`${field}Scale`]: 10 }
        : {}),
    }));
  const setReminders = (items: ReminderItem[]) =>
    draft.setValue((current) => ({
      ...current,
      helped: serializeReminders(items),
      helpedList: items,
    }));
  const [issue, setIssue] = useState<
    "empty" | "sleep" | { message: string } | null
  >(null);
  const reset = () => {
    try {
      const reportKey = sleepReportDraftKey(day);
      const review = store.getSnapshot().drafts[reportKey]?.value;
      if (morning && isSleepReportDraft(review) && review.linkedToCheckIn) store.clearDraft(reportKey);
      draft.resetDraft({
        ...checkInDefaults(checkIn, period),
        dailyWriting: true,
        note: "",
      });
      setIssue(null);
    } finally {
      reflectionSave.resume();
    }
  };
  const hasContent =
    moods.length ||
    energy !== null ||
    stress !== null ||
    (!morning && (mentalEffort != null || physicalEffort != null)) ||
    helped.trim() ||
    (morning && hasMorningSleepContent(morningSleep));
  const sleepError =
    issue === "sleep" ? parseMorningSleepDraft(morningSleep).error : null;

  async function save() {
    if (locked || saveInFlight.current) return;
    const parsedMorning = morning ? parseMorningSleepDraft(morningSleep) : null;
    if (parsedMorning?.error) {
      setIssue("sleep");
      return;
    }
    if (!hasContent) {
      setIssue("empty");
      return;
    }
    setIssue(null);
    saveInFlight.current = true;
    setSubmitting(true);
    let saved = false;
    try {
      const key = checkInDraftKey(day, period);
      const hadDraft = Object.hasOwn(store.getSnapshot().drafts, key);
      const confirmed = await reflectionSave.pauseAndDrain();
      store.synchronize();
      const submittedRecord = store.getSnapshot().drafts[key];
      const reportKey = sleepReportDraftKey(day);
      const submittedReview = morning ? store.getSnapshot().drafts[reportKey] : undefined;
      prepareCheckInSubmission(draft.value, submittedRecord?.value, hadDraft);
      const writingRecord = store.getSnapshot().drafts[writing.key];
      const latestWriting = writingRecord?.value;
      if (
        (isDailyWritingDraft(latestWriting) && latestWriting.note !== note) ||
        (writing.draft && !writingRecord && note !== confirmed.note)
      )
        throw new Error(
          "The daily page changed while you were saving. Review your writing and try again.",
        );
      const beforePreview = checkIn
        ? checkInNotificationSnapshot({
            ...checkIn,
            note: writing.page?.note ?? "",
          })
        : undefined;
      const result = await mutate("daily-check-ins", {
        day,
        period,
        note,
        sharedJournal: true,
        expectedUpdatedAt: isDailyWritingDraft(latestWriting)
          ? latestWriting.reflectionBaseUpdatedAt
          : confirmed.updatedAt,
        expectedCheckInAt: checkIn?.updatedAt ?? null,
        moods,
        energy,
        stress,
        energyScale: draft.value.energyScale ?? 5,
        stressScale: draft.value.stressScale ?? 5,
        helped,
        ...(morning
          ? {
              morningSleep: parsedMorning?.value ?? null,
              sleepHours:
                parsedMorning?.value?.totalSleepMinutes == null
                  ? null
                  : parsedMorning.value.totalSleepMinutes / 60,
            }
          : { mentalEffort, physicalEffort }),
      });
      const savedCheckIn = checkInForDay(
        result.data.dailyCheckIns,
        day,
        period,
      );
      if (!savedCheckIn)
        throw new Error(
          "Your save could not be confirmed. Your draft is still kept here; please try again.",
        );
      saved = true;
      // A different tab may have continued writing during this request. Import
      // its latest record before clearing only the exact draft we submitted.
      store.synchronize();
      if (
        writingRecord &&
        checkInSubmissionDraftUnchanged(
          writingRecord,
          store.getSnapshot().drafts[writing.key],
        )
      )
        store.clearDraft(writing.key);
      if (
        checkInSubmissionDraftUnchanged(
          submittedRecord,
          store.getSnapshot().drafts[key],
        )
      ) {
        draft.clearDraft();
        if (
          isSleepReportDraft(submittedReview?.value) && submittedReview.value.linkedToCheckIn &&
          checkInSubmissionDraftUnchanged(submittedReview, store.getSnapshot().drafts[reportKey])
        ) store.clearDraft(reportKey);
      }
      toast.success(
        checkIn
          ? "Check-in updated."
          : period === "morning"
            ? "Your morning, saved."
            : "Your day, saved.",
        {
          journalScope: result.notificationScope,
          ...(result.unchanged ? { variant: "unchanged" as const } : {}),
          heading: `${period === "morning" ? "Morning" : "Evening"} check-in ${checkIn ? "updated" : "saved"}.`,
          undo: result.undo
            ? { onUndo: result.undo, receipt: result.receipt }
            : undefined,
          details: {
            ...(savedCheckIn
              ? {
                  preview: {
                    ...(beforePreview ? { before: beforePreview } : {}),
                    after: checkInNotificationSnapshot({
                      ...savedCheckIn,
                      note,
                    }),
                  },
                }
              : {}),
            paragraphs: [
              "Your writing and check-in details are saved for this tracking day. Reopen the check-in whenever you want to add or change something.",
            ],
            facts: [
              { label: "Tracking day", value: formatDay(day) },
              {
                label: "Moods",
                value:
                  DAILY_MOODS.filter((mood) => moods.includes(mood.value))
                    .map((mood) => mood.label)
                    .join(", ") || "Not recorded",
              },
              {
                label: "Journal writing",
                value: note.trim() ? "Included" : "Not added",
              },
            ],
            links: [
              {
                label: "Edit this check-in",
                href: `/history/${day}?checkin=${period}`,
              },
              { label: "Browse Past Days", href: "/history" },
            ],
            footer: "Check-ins are saved separately from intake entries.",
          },
        },
      );
      onSaved();
    } catch (error) {
      // Server conflicts and concurrent local edits both keep the full draft.
      setIssue({
        message:
          error instanceof Error
            ? error.message
            : "Your check-in could not be saved. Your draft is still kept here.",
      });
    } finally {
      saveInFlight.current = false;
      if (!saved) {
        reflectionSave.resume();
        setSubmitting(false);
      }
    }
  }

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      aria-busy={locked}
      data-check-in-form={period}
    >
      <div role="separator" className={styles.horizon}>
        <CheckInSkyline period={period} />
      </div>
      {morning ? (
        <MorningSleepFields
          day={day}
          id={`${id}-morning`}
          value={morningSleep}
          onChange={(value) => setField("morningSleep", value)}
          disabled={locked}
        />
      ) : (
        <div className={styles.eveningFields} data-evening-check-in-fields>
          <DailyMoodPicker
            value={moods}
            onChange={(value) => setField("moods", value)}
            disabled={locked}
          />
          <EveningDayRatings
            id={`${id}-ratings`}
            day={day}
            energy={energy}
            stress={stress}
            energyScale={draft.value.energyScale}
            stressScale={draft.value.stressScale}
            mentalEffort={mentalEffort}
            physicalEffort={physicalEffort}
            checkIns={data?.dailyCheckIns}
            disabled={locked}
            onChange={setRating}
          />
          <CheckInSection
            caption={
              <>
                <ActionIcon name="sparkle" />
                Worth a Repeat
              </>
            }
            headingId={`${id}-helped-heading`}
            context="What worked"
            description="Name one thing that helped today. Give each idea its own line so you can find it again."
            detail={`${remindersCount(helped)} ${remindersCount(helped) === 1 ? "Item" : "Items"}`}
          >
            <SmallReminders
              day={day}
              id={`${id}-helped`}
              items={reminderItems(helped, draft.value.helpedList)}
              onChange={setReminders}
              disabled={locked}
            />
          </CheckInSection>
        </div>
      )}
      {issue === "empty" && !hasContent && (
        <DialogErrorPanel
          title="One detail is enough"
          message={
            morning
              ? "Add a sleep rating or another detail before saving."
              : "Add a feeling, rating, or another detail before saving."
          }
          jump={
            morning
              ? {
                  label: "Rate your sleep",
                  selector: '[data-sleep-field="sleepQuality"]',
                }
              : {
                  label: "Find a feeling",
                  selector: '[data-mood-library] input[type="search"]',
                }
          }
        />
      )}
      {sleepError && (
        <DialogErrorPanel
          title="Check your sleep details"
          message={sleepError}
        />
      )}
      {issue && typeof issue === "object" && (
        <DialogErrorPanel
          title="Couldn’t save your check-in"
          message={issue.message}
        />
      )}
      <div className={styles.submitArea} data-form-footer data-check-in-submit>
        <div className="flex w-full flex-col" data-draft-action-footer>
          {data && (
            <GoalCheckIn data={data} day={day} onNavigateAway={onSaved} />
          )}
          {morning ? (
            <button
              type="submit"
              className={styles.timelineCard}
              data-check-in-save
              data-check-in-launch
              data-dialog-primary-button
              disabled={locked}
              aria-busy={locked}
              aria-label={locked ? "Saving…" : "Save Check-In"}
            >
              <span className={styles.saveRow}>
                {locked ? (
                  <LoaderCircle aria-hidden="true" className={`${styles.saveMark} motion-safe:animate-spin`} />
                ) : (
                  <Stamp aria-hidden="true" className={styles.saveMark} strokeWidth={2.25} />
                )}
                <strong className={styles.saveTitle}>{locked ? "Saving…" : "Save Check-In"}</strong>
                <span className={styles.saveAside}>
                  {!locked && <span className={styles.saveDetail}>· Seal it</span>}
                  <ArrowRight className={styles.saveArrow} aria-hidden="true" />
                </span>
              </span>
            </button>
          ) : (
            <EmeraldCheckInAction
              type="submit"
              icon={locked ? LoaderCircle : Stamp}
              title={locked ? "Saving…" : "Save Check-In"}
              detail={locked ? undefined : "Seal it"}
              aria-label={locked ? "Saving…" : "Save Check-In"}
              aria-busy={locked}
              disabled={locked}
              data-check-in-save
              data-check-in-launch
              data-dialog-primary-button
            />
          )}
          <DraftResetFooter
            draft={{
              ...draft,
              hasDraft: draft.hasDraft,
              restored: draft.hasDraft && draft.restored,
              copy: {
                idle: checkIn
                  ? "Saved to this day. Edit anytime."
                  : "Save to this day. Edit anytime.",
              },
            }}
            saveLabel="Save Check-In"
            resetTitle={`Reset your ${morning ? "morning" : "evening"} check-in draft?`}
            resetDescription={`Discard your unfinished check-in edits for ${formatDay(day)}. Choose Keep Editing to carry on with this draft.`}
            resetDetail={`${morning ? "Sleep readings and ratings" : "Feelings, ratings and reminders"} ${checkIn ? "return to their saved values" : "return to their starting values"}.`}
            keptDetail="Your journal page, saved check-ins and logged doses stay on this day."
            canReset={draft.hasDraft}
            busy={locked}
            prepareReset={reflectionSave.pauseAndDrain}
            onReviewChange={setReviewingReset}
            onReset={reset}
          />
        </div>
      </div>
    </form>
  );
}
