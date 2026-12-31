"use client";

import { journalRouteBasis, assessReference, benzoDayReview, basisFor, captureBasis, comparisonLocks, displayRange, referenceRange } from "@/features/comparisons/comparison";
import { references, routeCountingNote } from "@/features/comparisons/references";
import { getMedicationCategory } from "@/features/medications/lib/medication-categories";
import comparisonStyles from "@/features/comparisons/comparison.module.css";
import { snapshotTimingIndex } from "@/features/timing-rules/calculation/selection-locks";

/** Shared create/edit workflow: restore the scoped draft, resolve its medication
 * and timestamp, preview the day totals, then validate and persist one intake.
 * The dialog shells own navigation and deletion; this form owns save receipts.
 */

import { DialogResetSweep } from "@/components/dialogs/dialog-reset-sweep";
import { DialogFooterButton } from "@/components/dialogs/dialog-footer-navigation";
import { Eye, PillBottle } from "lucide-react";
import { getMedicationColor } from "@/features/medications/lib/medication-appearance";
import { getMedicationFramePigment } from "@/features/medications/lib/medication-preview-colors";

import { useContext, useId, useImperativeHandle, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  DraftResetFooter,
  type IntakeDeletionActions,
} from "@/components/dialogs/draft-reset-footer";
import {
  correctedIssueField,
  DialogErrorPanel,
  fieldIssue,
  nativeDialogIssue,
  type DialogIssue,
} from "@/components/dialogs/dialog-error-panel";
import Link from "next/link";
import { IntakeSaveButton } from "@/components/buttons/intake-save-button";
import { MedicationSelect } from "@/features/medications/selection/medication-select";
import {
  assessTiming,
  intakeRuleLabel,
  sameIntakeTiming,
  timingConflictsAcknowledged,
} from "@/features/timing-rules/timing-rules";
import { useCurrentLock } from "@/features/timing-rules/current-lock";
import { IntakeDraftResetContext } from "./intake-draft-picker";
import { IntakeDraftStatus } from "./intake-draft-status";
import { LockHint } from "@/features/timing-rules/lock-hint";
import { TimingReadout } from "@/features/timing-rules/timing-readout";
import { useIntakeRule } from "@/features/timing-rules/use-intake-rule";
import { intakeReviewScope } from "../lib/intake-review-scope";
import { reviewEntries } from "../lib/intake-day-review";
import { IntakeReviewBody } from "./intake-review-body";
import { TimelineTimingRules } from "@/features/timing-rules/timing-status";
import { IntakePreviewSkeleton } from "./intake-preview-skeleton";
import { projectedGoalReadings } from "@/features/goals/lib/goal-progress";
import { IntakeGoalProjection } from "@/features/goals/intake-goal-projection";
import { FinalLookHeading } from "./final-look-heading";
import { ReceiptHeading } from "./receipt-day-preview";
import {
  IntakeSectionContext,
} from "./intake-section-context";
import { priorMedicationIntake } from "../lib/intake-context";
import { IntakeQuantityShortcuts } from "./intake-quantity-shortcuts";
import { IntakeAmountField } from "./intake-amount-field";
import { TimingLockStatus } from "./timing-lock-status";
import { IntakeFieldLockStatus, IntakeTimingSection } from "./intake-date-time-fields";
import { reminderDraftKey } from "../lib/intake-reminders";
import { useIntakeTiming } from "./use-intake-timing";
import { SecondaryIntakeButton } from "@/components/buttons/secondary-intake-button";
import { notifyIntakeSaved } from "./notify-intake-saved";
import {
  intakeNotificationSnapshot,
  medicationNotificationSnapshot,
} from "@/features/notifications/lib/notification-change-preview";
import {
  getMedicationType,
  medicationQuantityControls,
} from "@/features/medications/lib/medication-types";
import { useJournal, useDailyDerived } from "@/providers/journal-provider";
import { sameDraftRevision } from "@/lib/journal-drafts";
import { useJournalWorkspace, usePersistentDraft } from "@/providers/journal-drafts";
import {
  intakeDraftDisplayTime,
  intakeDraftTimestamp,
  isIntakeFormDraft,
  newIntakeFormDraft,
  freshIntakeDialog,
} from "../lib/intake-form-draft";
import {
  dayKey,
  dayIntakes,
  doseMg,
  totalsForDay,
  type AppData,
  type Intake,
} from "@/lib/domain";
import { Label } from "@/components/ui/label";
import {
  preferredIntakeRoute,
  sortIntakeRoutesByUsage,
} from "../lib/intake-routes";
import { IntakeRouteSelect } from "./intake-route-select";
import {
  resolveIntakeQuantity,
  stepEditableIntakeQuantity,
  intakeQuantityShortcuts,
  formatQuantityShortcut,
} from "../lib/intake-quantity";

import { DEFAULT_INTAKE_DECIMALS, intakePrecision } from "@/features/medications/lib/intake-precision";
import { DialogSubsection, DialogSubsectionHeader } from "@/components/dialogs/dialog-subsection";
import checkStyles from "@/features/check-ins/daily-check-in.module.css";
import styles from "./intake-form.module.css";
import contextStyles from "./intake-section-context.module.css";

/** An intake ID selects edit mode. Historical and reminder entry points keep
 * independent draft keys, while all entry points can use the shared time pin.
 */
export function IntakeForm({
  draftKey,
  intake,
  initialReview,
  initialDay,
  reminder,
  onSaved,
  onDelete,
  deletionSnapshot,
}: {
  draftKey?: string;
  initialReview?: "reset" | "delete";
  intake?: Intake;
  initialDay?: string;
  reminder?: { medicationId: string; day: string };
  onSaved: () => void;
  onDelete?: IntakeDeletionActions;
  deletionSnapshot?: AppData;
}) {
  const { data: liveData, mutate, busy, now, refresh } = useJournal();
  const derived = useDailyDerived();
  const resetControl = useContext(IntakeDraftResetContext);
  const data = deletionSnapshot ?? liveData;
  const formId = useId();
  const submitPending = useRef(false);
  const { medications: catalog } = data!;
  const medications = useMemo(
    () =>
      catalog.filter(
        (m) => !m.archived || m.id === intake?.medicationId,
      ),
    [catalog, intake?.medicationId],
  );
  const timezone = data!.settings.timezone;
  const reminderMedication = reminder
    ? medications.find((m) => m.id === reminder.medicationId)
    : undefined;
  const { store, openDialog } = useJournalWorkspace();
  const sweep = useContext(DialogResetSweep);
  const key = draftKey ?? (intake ? `intake:edit:${intake.id}` : reminder
    ? reminderDraftKey(reminder.medicationId, reminder.day) : `intake:new:${initialDay ?? "today"}`);
  const draft = usePersistentDraft(
    key,
    () =>
      newIntakeFormDraft({
        intake,
        initialDay,
        medications,
        reminderMedication,
        intakes: data!.intakes,
        timezone,
      }),
    isIntakeFormDraft,
  );
  const timing = useIntakeTiming({
    draft: draft.value,
    hasDraft: draft.hasDraft,
    editing: Boolean(intake),
    rememberTiming: draftKey ? preference => draft.setValue(current => preference.mode === "pinned"
      ? { ...current, initialTimestamp: preference.initialTimestamp, takenAt: preference.takenAt, timezone: preference.timezone, clockMode: "pinned" }
      : { ...current, clockMode: "automatic" }) : undefined,
    startWithLiveClock: !!reminder && !draft.value.reminderUsesTimeLock,
    initialDay,
    timezone,
    now: now ?? new Date(),
    savedTimestamp: intake?.takenAt,
  });
  function enableSharedTimeLock() {
    if (reminder && !draft.value.reminderUsesTimeLock)
      draft.setValue((current) => ({ ...current, reminderUsesTimeLock: true }));
  }
  const draftFeedback = {
    ...draft,
    hasDraft: draft.hasDraft || timing.pinned,
    restored:
      (draft.hasDraft && draft.restored) || (timing.pinned && timing.restored),
    // Each save status must report the least durable of the two draft stores.
    status:
      timing.pinned && timing.status !== "saved" ? timing.status : draft.status,
  };
  const { medicationId } = draft.value;
  const quantity = medicationId ? draft.value.quantity : "";
  const preferredRoute = (id: string) =>
    derived
      ? (derived.intakePreferences[id]?.route ?? "oral")
      : preferredIntakeRoute(id, data!.intakes);
  const route =
    draft.value.route ??
    (intake
      ? (intake.route ?? "unspecified")
      : medicationId
        ? preferredRoute(medicationId)
        : undefined);
  const takenAt = intakeDraftDisplayTime(timing.draft, timezone);
  const {
    initialTimestamp,
    takenAt: sourceTime,
    timezone: sourceZone,
  } = timing.draft;
  const contextTime = useMemo(() => {
    try {
      return intakeDraftTimestamp({
        initialTimestamp,
        takenAt: sourceTime,
        timezone: sourceZone,
      });
    } catch {
      return "";
    }
  }, [initialTimestamp, sourceTime, sourceZone]);
  const previousIntake = useMemo(
    () =>
      priorMedicationIntake(
        data!.intakes,
        medicationId,
        contextTime,
        intake?.id,
      ),
    [data, medicationId, contextTime, intake?.id],
  );
  const ownClock = draftKey ? {
    initialTimestamp: timing.draft.initialTimestamp,
    takenAt: timing.draft.takenAt,
    timezone: timing.draft.timezone,
    clockMode: timing.pinned ? "pinned" as const : "automatic" as const,
  } : undefined;
  const setQuantity = (value: string) =>
    draft.setValue((current) => ({ ...current, ...ownClock, quantity: value }));
  const [error, setError] = useState<DialogIssue | null>(null);
  const medication = medications.find((m) => m.id === medicationId);
  const fallbackIntake =
    intake?.medicationId === medicationId ? intake : undefined;
  const strength = medication?.strengthMg ?? fallbackIntake?.strengthMg ?? 0;
  const medicationForm = medication?.form ?? fallbackIntake?.medicationForm;
  const type = getMedicationType(medicationForm);
  const precision = intakePrecision(medication?.decimalPrecision);
  const scale = 10 ** precision;
  const { increment: preferredStep, presets: fallbackPresets } = medicationQuantityControls(
    medicationForm,
    medication?.name ?? fallbackIntake?.medicationName,
  );
  const increment = Math.max(1, Math.round(preferredStep * scale)) / scale;
  const presets = intakeQuantityShortcuts(
    medicationId,
    data!.intakes,
    medication?.defaultQuantity,
    fallbackPresets,
    derived && precision === DEFAULT_INTAKE_DECIMALS
      ? (derived.intakePreferences[medicationId]?.quantities ?? [])
      : undefined,
    precision,
  );
  const {
    editorQuantity,
    visibleQuantity,
    effectiveQuantity,
    validQuantity,
    originalQuantityPreserved,
  } = resolveIntakeQuantity(
    quantity,
    fallbackIntake?.quantity,
    reminderMedication?.id === medicationId
      ? (reminderMedication.defaultQuantity ?? 1)
      : undefined,
    medication?.decimalPrecision,
  );
  const referenceBasis = fallbackIntake ? basisFor(fallbackIntake, medication) : captureBasis(medication);
  const estimate = referenceRange(referenceBasis, "benzodiazepine", effectiveQuantity ?? 1, route);
  const logging = useIntakeRule(
    data!, medicationId, medicationForm, intake, contextTime, timing.followsClock, now, effectiveQuantity ?? 1, referenceBasis, estimate, route,
  );
  const [reviewedTotals, setReviewedTotals] = useState<string[]>([]);
  const comparisonWarnings = contextTime && validQuantity && effectiveQuantity !== null
    ? comparisonLocks(data!, { medicationId, takenAt: contextTime, quantity: effectiveQuantity, route }, intake)
    : [];
  const comparisonBlocked = comparisonWarnings.some(item => !reviewedTotals.includes(item.key));
  const reset = () => {
    setReviewedTotals([]);
    logging.resetOverride();
    timing.reset("form");
    draft.resetDraft(
      newIntakeFormDraft({
        intake,
        initialDay,
        medications,
        reminderMedication,
        intakes: data!.intakes,
        timezone,
      }),
    );
    setError(null);
  };
  const startFresh = () => openDialog(freshIntakeDialog(initialDay ?? (intake ? dayKey(new Date(intake.takenAt), timezone) : reminder?.day)));
  useImperativeHandle(resetControl, () => () => {
    if (sweep) sweep.begin(reset, startFresh);
    else { reset(); startFresh(); }
  });
  const { applicable, preview } = logging;
  const locked = logging.blocked && !logging.unlocked;
  const rawDose = validQuantity ? strength * effectiveQuantity! : null;
  const calculatedDose =
    rawDose !== null && rawDose > 0 && rawDose < 0.01
      ? rawDose
      : validQuantity
        ? doseMg({ strengthMg: strength, quantity: effectiveQuantity! })
        : null;
  const stepQuantity = (delta: number) => {
    if (delta < 0 && visibleQuantity !== null && visibleQuantity <= increment)
      return;
    const next = stepEditableIntakeQuantity(editorQuantity, delta, precision);
    if (next !== null)
      setQuantity(
        delta < 0 && Number(next) < increment ? String(increment) : next,
      );
  };
  const previewTime = contextTime;
  const belongsTo = previewTime ? dayKey(previewTime, timezone) : "";
  const hasPreview = Boolean(
    belongsTo &&
    validQuantity &&
    effectiveQuantity !== null &&
    (medication || fallbackIntake) &&
    route !== undefined,
  );

  const dayEntries = useMemo(
    () => belongsTo ? dayIntakes(data!, belongsTo) : [],
    [data, belongsTo],
  );
  const otherIntakes = useMemo(() => {
    if (!belongsTo || !medicationId) return { count: 0, totalMg: 0, savedCount: 0, savedMg: 0 };
    const saved = totalsForDay(data!, belongsTo).find(
      (total) => total.medicationId === medicationId,
    );
    const edited = intake
      ? dayEntries.find(
          (entry) =>
            entry.id === intake.id && entry.medicationId === medicationId,
        )
      : undefined;
    const totalMg = saved?.totalMg ?? 0;
    return {
      savedCount: saved?.count ?? 0,
      savedMg: totalMg,
      count: (saved?.count ?? 0) - (edited ? 1 : 0),
      totalMg: Number((totalMg - (edited ? doseMg(edited) : 0)).toFixed(8)),
    };
  }, [belongsTo, data, dayEntries, intake, medicationId]);
  const includingDraftMg =
    calculatedDose === null
      ? null
      : Number((otherIntakes.totalMg + calculatedDose).toFixed(8));
  const includingDraftCount =
    includingDraftMg === null ? null : otherIntakes.count + 1;
  const previewGoals = useMemo(
    () =>
      data && hasPreview && calculatedDose !== null && effectiveQuantity !== null
        ? projectedGoalReadings(
            data,
            belongsTo,
            medicationId,
            calculatedDose,
            effectiveQuantity,
            intake?.id,
          )
        : [],
    [data, hasPreview, belongsTo, medicationId, calculatedDose, effectiveQuantity, intake?.id],
  );
  const previewHintId = `${formId}-preview-hint`;
  let previewHint: string;
  let previewField: string;
  if (!medication && !fallbackIntake) {
    previewField = "#intake-medication";
    previewHint = "Choose a medication to see the entry you’ll save.";
  } else if (!validQuantity) {
    previewField = "#intake-quantity";
    previewHint = "Enter the amount you took to see the dose on your card.";
  } else if (!belongsTo) {
    previewField = "[data-intake-date]";
    previewHint =
      "Set the date and time you took this dose to see it on your card.";
  } else if (route === undefined) {
    previewField = "#intake-route";
    previewHint = "Choose how you took this medication to complete your card.";
  } else {
    previewField = "";
    previewHint = "";
  }

  const draftMedicationName = medication?.name ?? fallbackIntake?.medicationName;
  const draftProjection = (logging.blocked && preview) || logging.projection;
  const timingSeries = applicable.find(({ rule }) => rule === draftProjection?.rule)
    ?? applicable.reduce<(typeof applicable)[number] | undefined>(
      (longest, candidate) => !longest || candidate.rule.minutes > longest.rule.minutes ? candidate : longest,
      undefined,
    );
  const timingRule = timingSeries?.rule;
  // The preview excludes the intake being edited; the current saved lock includes it.
  const savedIndex = useMemo(
    () => intake && data?.timingRules?.length ? snapshotTimingIndex(data) : undefined,
    [data, intake],
  );
  const savedSeries = timingRule && savedIndex?.series.get(timingRule.scope + ":" + timingRule.target);
  const savedWindows = (savedSeries ?? timingSeries)?.entries;
  const review = useMemo(() => data ? intakeReviewScope(data, medicationId) : undefined, [data, medicationId]);
  const benzo = benzoDayReview(data!, belongsTo, referenceBasis, effectiveQuantity ?? 0, route, intake?.id);
  const groupReview = !!benzo || Boolean(review);
  const receiptEntries = benzo?.entries ?? reviewEntries(dayEntries, medicationId, intake?.id, undefined, review?.members);
  const currentLock = useCurrentLock(savedWindows, logging.clock);
  const footerActions = (
    <DraftResetFooter
      initialReview={initialReview}
      saveLabel={intake ? "Save Edits" : "Save Intake"}
      resetTitle={draftMedicationName ? `Reset the intake draft for ${draftMedicationName}?` : "Reset this new intake draft?"}
      resetDetail={(intake ? "Discard these edits and start a new intake. The logged dose stays saved." : "Discard this dose and start fresh.") + (timing.pinned ? " Its pinned time will also clear." : "")}
      draft={draftFeedback}
      renderDraftStatus={() => (
          <IntakeDraftStatus
            draftKey={draft.hasDraft ? key : undefined}
            sharedPin={timing.pinned && !draft.value.clockMode}
            storage={draftFeedback.status}
            timezone={timezone}
          />
      )}
      additionalAction={<DialogFooterButton icon={Eye} label="Review" onClick={() => {
        const heading = document.getElementById(formId + "-receipt");
        heading?.focus({preventScroll:true});
        heading?.scrollIntoView({block:"start",behavior:"instant"});
      }} />}
      canReset={draftFeedback.hasDraft || timing.followingCurrentTime}
      busy={busy}
      onReset={reset}
      afterReset={startFresh}
      fadeActionsUntilBottom
      deletion={
        intake && onDelete ? { ...onDelete, intake, timezone } : undefined
      }
    />
  );

  if (!medications.length && !intake)
    return (
      <form
        id={formId}
        data-intake-form="new"
        className={`${checkStyles.form} ${checkStyles.intakeHeaderSpacing}`}
      >
        <DialogSubsectionHeader
          abbreviate={false}
          caption={<span className={contextStyles.priorLog}>Medication</span>}
          context="Set up"
          headingId={`${formId}-medication-heading`}
          detail={
            <span className="inline-flex items-center gap-1.5">
              <PillBottle size={14} aria-hidden="true" />
              0 active
            </span>
          }
          description="Add the name and strength from your medication packaging, then come back to log a dose."
        />
        <div
          className={styles.footer}
          data-form-footer
          data-draft-action-footer
        >
          <SecondaryIntakeButton
            nativeButton={false}
            role="link"
            onKeyDown={(event) => { if (event.key === " ") event.preventBaseUIHandler(); }}
            onKeyUp={(event) => { if (event.key === " ") event.preventBaseUIHandler(); }}
            render={<Link href="/medications" />}
            detail="Set up"
            onClick={onSaved}
          >
            Add Medication
          </SecondaryIntakeButton>
          {footerActions}
        </div>
      </form>
    );

  /** Recheck the effective timestamp and rule conflicts at submission. The
   * receipt is built from the committed response, including replacement IDs.
   */
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || submitPending.current) return;
    const form = event.currentTarget;
    setError(null);
    try {
      if (!medication && !fallbackIntake) {
        setError(
          fieldIssue(
            "Choose an available medication. Your draft is still here.",
            "#intake-medication",
            "Choose medication",
          ),
        );
        return;
      }
      if (route === undefined) {
        setError(
          fieldIssue(
            "Choose how you took this medication. Your draft is still here.",
            "#intake-route",
            "Choose route",
          ),
        );
        return;
      }
      const amount = effectiveQuantity;
      if (!validQuantity || amount === null) {
        setError(
          fieldIssue(
            `Enter an amount from ${1 / scale} to 10000. ${precision === 0 ? "Use whole units." : `Use up to ${precision} decimal place${precision === 1 ? "" : "s"}.`}`,
            "#intake-quantity",
            "Edit amount",
          ),
        );
        return;
      }
      const nativeIssue = nativeDialogIssue(form);
      if (nativeIssue) {
        setError(nativeIssue);
        return;
      }
      // The draft stores its original instant and the zone of any edited field.
      const submitTime = new Date();
      const timestamp = applicable.length && timing.followsClock
        ? submitTime.toISOString()
        : intakeDraftTimestamp(timing.draft);
      const locks = comparisonLocks(data!, { medicationId, quantity: amount, route, takenAt: timestamp }, intake);
      if (locks.some(item => !reviewedTotals.includes(item.key))) {
        setError(fieldIssue("Review the daily comparison total before saving.", "#comparison-lock", "Review total"));
        return;
      }
      const selectedAt = Date.parse(timestamp);
      const conflicts = sameIntakeTiming(intake, medicationId, selectedAt) && (!applicable.some(s => s.rule.diazepamThresholdMg) || (amount === intake?.quantity && journalRouteBasis(route) === journalRouteBasis(intake?.route)))
        ? []
        : assessTiming(applicable, selectedAt, amount, estimate).conflicts;
      if (!timingConflictsAcknowledged(conflicts, logging.acknowledged)) {
        if (!locked) void refresh();
        return;
      }
      // This runs only from onSubmit, so it must check the actual submit time.
      if (selectedAt > submitTime.getTime()) {
        setError(
          fieldIssue(
            "Choose a time that has already happened.",
            "[data-intake-clock]",
            "Review time",
          ),
        );
        return;
      }
      const submittedDraft = store.getSnapshot().drafts[key];
      submitPending.current = true;
      const saved = await mutate(
        intake ? `intakes/${intake.id}` : "intakes",
        {
          medicationId,
          quantity: amount,
          ...(!intake && draft.value.submissionId && { draftId: draft.value.submissionId }),
          route,
          takenAt: timestamp,
          ...(locks.length ? { comparisonOverride: locks.map(item => item.key) } : {}),
          ...(conflicts.length ? { timingOverride: conflicts } : {}),
          ...(reminder?.medicationId === medicationId
            ? {
                reminderDay: timing.pinned
                  ? dayKey(timestamp, timezone)
                  : reminder.day,
              }
            : {}),
          // Legacy notes remain intact when editing an existing record.
          ...(intake ? { note: intake.note } : {}),
        },
        intake ? "PATCH" : "POST",
      );
      notifyIntakeSaved({ saved, data: data!, intake, timestamp, medicationId, timingRule: groupReview && timingRule?.scope === "category" ? timingRule : undefined });
      store.synchronize();
      if (sameDraftRevision(submittedDraft, store.getSnapshot().drafts[key])) store.clearDraft(key);
      onSaved();
    } catch (err) {
      if (submitPending.current) void refresh();
      setError({
        message:
          err instanceof Error ? err.message : "Unable to save. Try again.",
      });
    } finally {
      submitPending.current = false;
    }
  };

  return (
    <form
      id={formId}
      onSubmit={submit}
      noValidate
      onChange={(event) => {
        if (
          error?.jump?.selector !== "#intake-quantity" &&
          correctedIssueField(error, event.target)
        )
          setError(null);
      }}
      className={`${checkStyles.form} ${checkStyles.intakeHeaderSpacing} ${styles.inputTypography}`}
      data-intake-form={intake ? "edit" : "new"}
      data-log-locked={locked}
    >
      <fieldset
        disabled={busy}
        className="flex min-w-0 flex-col gap-[var(--form-row-gap)]"
      >
        <DialogSubsection
          abbreviate={false}
          caption={<span className={contextStyles.priorLog}>Medication</span>}
          contextSeparator="·"
          context={(medication?.name || fallbackIntake?.medicationName) && <span className={contextStyles.priorLog}><b>{medication?.name || fallbackIntake?.medicationName}</b></span>}
          headingId={`${formId}-medication-heading`}
          detail={
            <IntakeSectionContext
              kind="medication"
              previous={previousIntake}
              takenAt={contextTime}
              hasMedication={Boolean(medication || fallbackIntake)}
            />
          }
        >
          <div className={styles.medicationSection}>
            <div
              className="grid min-w-0 grid-cols-1 gap-[8px] min-[360px]:grid-cols-[minmax(0,1fr)_118px] sm:grid-cols-[minmax(0,1fr)_125px]"
              data-intake-medication-route-fields
            >
              <div className="form-field min-w-0" data-medication-locked={locked}>
                <div className={styles.medicationLabelRow}>
                  <Label htmlFor="intake-medication">Medication</Label>
                  <IntakeFieldLockStatus locked={locked} />
                </div>
                <MedicationSelect
                  medications={medications}
                  value={medicationId}
                  fallbackIntake={fallbackIntake}
                  onValueChange={(value) => {
                    if (error?.jump?.selector === "#intake-medication")
                      setError(null);
                    draft.setValue((current) => ({
                      ...current,
                      ...ownClock,
                      medicationId: value,
                      route: (
                        !intake && value !== current.medicationId
                          ? ((!current.medicationId
                              ? current.route
                              : undefined) ?? preferredRoute(value))
                          : current.route),
                      quantity:
                        !intake && value !== current.medicationId
                          ? String(
                              medications.find((item) => item.id === value)
                                ?.defaultQuantity ?? 1,
                            )
                          : current.quantity,
                    }));
                  }}
                />
              </div>
              <div className="form-field min-w-0">
                <Label htmlFor="intake-route">Intake route</Label>
                <IntakeRouteSelect
                  value={route}
                  getRoutes={() => sortIntakeRoutesByUsage(
                    medicationId,
                    data!.intakes,
                    derived
                      ? (derived.intakePreferences[medicationId]?.routes ??
                          derived.routes)
                      : undefined,
                  )}
                  disabled={busy}
                  onValueChange={(value) => {
                    if (error?.jump?.selector === "#intake-route")
                      setError(null);
                    draft.setValue((current) => ({ ...current, ...ownClock, route: value }));
                  }}
                />
              </div>
            </div>
            {!medication && !fallbackIntake && medicationId && (
              <p
                role="status"
                className="text-xs leading-relaxed text-muted-foreground"
              >
                That medication is no longer available. Choose another to
                continue this draft.
              </p>
            )}
            <div className={styles.amountControls}>
              <IntakeQuantityShortcuts
                precision={precision}
                amounts={presets}
                increment={increment}
                resetKey={medicationId}
                disabled={busy || (!medication && !fallbackIntake)}
                value={medication || fallbackIntake ? visibleQuantity : null}
                strengthMg={strength}
                unit={type.unit}
                units={type.units}
                onSelect={(amount) => setQuantity(String(amount))}
              />
              <div className="form-field">
                <div className={styles.amountHeading}>
                  <Label id="intake-quantity-label" htmlFor="intake-quantity">
                    Amount Taken
                  </Label>
                  <span
                    id="intake-amount-step-hint"
                    className={styles.amountHint}
                  >
                    {medication || fallbackIntake ? (
                      <>
                        <strong>± {formatQuantityShortcut(increment)}</strong> per
                        tap
                      </>
                    ) : (
                      "Quantity → dose"
                    )}
                  </span>
                </div>
                <IntakeAmountField
                  precision={medication?.decimalPrecision}
                  value={editorQuantity}
                  onChange={setQuantity}
                  onStep={stepQuantity}
                  increment={increment}
                  medicationColor={medication?.color}
                  form={medicationForm ?? "other"}
                  medicationIcon={medication?.icon}
                  medicationIconRotation={medication?.iconRotation}
                  unit={visibleQuantity === 1 ? type.unit : type.units}
                  strengthMg={strength}
                  calculatedDose={calculatedDose}
                  originalQuantityPreserved={originalQuantityPreserved}
                  disabled={busy || (!medication && !fallbackIntake)}
                  empty={!medication && !fallbackIntake}
                  invalid={
                    error?.jump?.selector === "#intake-quantity" && !validQuantity
                  }
                />
              </div>
            </div>
          </div>
        </DialogSubsection>
        <div className={checkStyles.sectionDivider} role="separator" />
        <IntakeTimingSection
          headingId={`${formId}-timing-heading`}
          context={
            <IntakeSectionContext
              kind="timing"
              previous={previousIntake}
              takenAt={contextTime}
              hasMedication={Boolean(medication || fallbackIntake)}
            />
          }
          value={takenAt}
          onChange={(value) => {
            enableSharedTimeLock();
            timing.pin(value);
          }}
          onFix={() => {
            enableSharedTimeLock();
            timing.fixTime();
          }}
          onReset={timing.reset}
          pinned={timing.pinned}
          onEditingChange={timing.editingChanged}
          ruleStatus={<TimingLockStatus data={data!} medicationId={medicationId} form={medicationForm} now={logging.clock} />}
          timezone={timezone}
          disabled={busy}
        >
          {timingRule && timingSeries && savedWindows && (
            <div className={styles.timingSummary}>
              <TimingReadout
                name={intakeRuleLabel(timingRule, data!.medications)}
                projectionHistory={timingSeries.entries}
                projection={validQuantity ? draftProjection : undefined}
                now={logging.clock}
                zone={timezone}
              />
            </div>
          )}
        </IntakeTimingSection>
      </fieldset>

      <div className={styles.closingRegion}>
        <div
          className={`${checkStyles.sectionDivider} ${styles.previewDivider}`}
          role="separator"
        />
        <DialogSubsection
          abbreviate={false}
          recap
          footer={hasPreview && <p className={styles.sectionNote} id={previewHintId}>
            {intake ? "Saving replaces the original entry. The total includes your edit once." : "The total includes this draft. Earlier doses keep their recorded strengths."}
          </p>}
          customHeader={
            <ReceiptHeading
              id={formId + "-receipt"}
              name={benzo ? "Benzodiazepines" : review?.label ?? draftMedicationName}
              group={groupReview}
              count={belongsTo && medicationId ? (groupReview ? receiptEntries.length : otherIntakes.savedCount) : undefined}
              mg={groupReview ? receiptEntries.reduce((sum, item) => sum + doseMg(item), 0) : otherIntakes.savedMg}
            />
          }
        >
          <div
            className={styles.receiptBody}
            style={{ "--medication-frame-pigment": getMedicationFramePigment(medication?.color) } as CSSProperties}
          >
            {hasPreview && referenceBasis.groups.map(group => {
              const { amount, reason } = assessReference(referenceBasis, group, effectiveQuantity!, route);
              return <div className={comparisonStyles.entry} key={group}>
                <span>{getMedicationCategory(group).label} · This entry</span>
                <strong>{amount ? "≈ " + displayRange(amount) + " " + references[group].unit : reason}</strong>
                {!amount && journalRouteBasis(route) !== "oral" && <button type="button" className={comparisonStyles.routeLink}
                  onClick={event => event.currentTarget.closest("form")?.querySelector<HTMLElement>("#intake-route")?.focus()}>
                  Review recorded route
                </button>}
              </div>;
            })}
            {hasPreview && !benzo && route === "nasal" && referenceBasis.groups.length > 0 &&
              <small className={comparisonStyles.entry}>{routeCountingNote}</small>}
            <section
              className={styles.preview}
              data-final-look-section
              data-preview-empty={!hasPreview || undefined}
              aria-labelledby="intake-preview-title"
            >
              <FinalLookHeading
                id="intake-preview-title"
                showIcon
                color={getMedicationColor(medication?.color)}
                receiptGlow
                motion={false}
              />
              {hasPreview && effectiveQuantity !== null && includingDraftMg !== null && includingDraftCount !== null ? (
                <TimelineTimingRules data={data!}>
                  <IntakeReviewBody
                    before={fallbackIntake ? intakeNotificationSnapshot(fallbackIntake, medication, timezone) : undefined}
                    after={{
                      kind: "intake", name: draftMedicationName!,
                      medication: medication ? medicationNotificationSnapshot(medication) : undefined,
                      strengthMg: strength, quantity: effectiveQuantity, form: medicationForm,
                      route, takenAt: previewTime, timeZone: timezone,
                    }}
                    entry={{
                      id: "receipt-draft", medicationId, medicationName: draftMedicationName!,
                      medicationForm, route, strengthMg: strength, quantity: effectiveQuantity,
                      takenAt: previewTime, createdAt: previewTime, note: "",
                    }}
                    benzo={benzo?.receipt} groupReview={groupReview} medications={data!.medications} saved={receiptEntries}
                    today={now ? dayKey(now, timezone) : undefined}
                    priorCount={otherIntakes.savedCount} priorMg={otherIntakes.savedMg}
                    count={includingDraftCount} mg={includingDraftMg}
                    editing={Boolean(intake)}
                  />
                </TimelineTimingRules>
              ) : (
                <IntakePreviewSkeleton hint={previewHint} id={previewHintId} color={medication?.color} icon={medication?.icon} onChoose={() => {
                  if (previewField) document.getElementById(formId)?.querySelector<HTMLElement>(previewField)?.focus();
                }} />
              )}
            </section>
          </div>
        </DialogSubsection>
        {data && previewGoals.length > 0 && (
          <div className={styles.goalsSection}>
            <IntakeGoalProjection
              readings={previewGoals}
              medication={medication}
              name={medication?.name ?? fallbackIntake?.medicationName ?? ""}
              data={data}
              day={belongsTo}
              editing={Boolean(intake)}
              onNavigateAway={onSaved}
            />
          </div>
        )}
        {error &&
          !(error.jump?.selector === "#intake-quantity" && validQuantity) && (
            <DialogErrorPanel
              title={
                error.jump
                  ? "Before you log this dose"
                  : "Couldn’t save this intake"
              }
              {...error}
            />
          )}
        <div
          className={styles.footer}
          data-form-footer
          data-draft-action-footer
        >
          {logging.blocked && preview && (
            <LockHint
              id={formId + "-lock"}
              preview={preview}
              {...currentLock}
              timezone={timezone}
              subjectName={intakeRuleLabel(preview.rule, data!.medications)}
              unlocked={logging.unlocked}
              disabled={busy}
              onToggle={logging.unlocked ? logging.resetOverride : logging.unlock}
            />
          )}
          {comparisonWarnings.length > 0 && <div id="comparison-lock" className={comparisonStyles.lock} tabIndex={-1}>
            <strong>Daily comparison review</strong>
            {comparisonWarnings.map(({goal, total, proposed, comparable, reason}) => <div key={goal.group}>
              <strong>{getMedicationCategory(goal.group).label}</strong>
              <p>{comparable ? displayRange(total) + " " + references[goal.group].unit : "Day estimate unavailable"} · Goal {goal.limit} {references[goal.group].unit}</p>
              <small>{proposed ? "Includes this intake." : reason} {total.missing > 0 && `${total.missing} ${total.missing === 1 ? "entry has" : "entries have"} no estimate. Goal progress is incomplete.`}</small>
            </div>)}
            <label><input type="checkbox" checked={!comparisonBlocked} onChange={e => setReviewedTotals(e.target.checked ? comparisonWarnings.map(item => item.key) : [])}/> I reviewed this entry and want to record it.</label>
          </div>}
          <IntakeSaveButton
            action={intake ? "edit" : "create"}
            describedBy={[logging.blocked ? formId + "-lock" : previewHintId, comparisonWarnings.length ? "comparison-lock" : ""].filter(Boolean).join(" ")}
            locked={locked || comparisonBlocked}
            pending={busy}
          />
          {footerActions}
        </div>
      </div>
    </form>
  );
}
