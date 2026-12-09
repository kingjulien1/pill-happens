"use client";

/** Shared create/edit workflow: restore the scoped draft, resolve its medication
 * and timestamp, preview the day totals, then validate and persist one intake.
 * The dialog shells own navigation and deletion; this form owns save receipts.
 */

import { CalendarClock, PillBottle } from "lucide-react";
import { getMedicationColor } from "@/features/medications/lib/medication-appearance";
import { sortMedicationsByUsage } from "@/features/medications/lib/medication-usage";

import { useId, useMemo, useRef, useState } from "react";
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
import { intakeLaunchFace } from "@/lib/design/today-control-paint";
import { IntakeSaveButton } from "@/components/buttons/intake-launch-button";
import { IntakeMedicationSelect } from "./intake-medication-select";
import {
  assessTiming,
  intervalText,
  ruleLabel,
  sameIntakeTiming,
  timingConflictsAcknowledged,
} from "@/features/timing-rules/timing-rules";
import { LockHint, LockMessage } from "@/features/timing-rules/lock-hint";
import { TimingReadout } from "@/features/timing-rules/timing-status";
import { useIntakeRule } from "@/features/timing-rules/use-intake-rule";
import timingStyles from "@/features/timing-rules/timing-status.module.css";
import { IntakeReceiptCard } from "./intake-receipt-card";
import { IntakePreviewSkeleton } from "./intake-preview-skeleton";
import { projectedGoalReadings } from "@/features/goals/lib/goal-progress";
import { IntakeGoalProjection } from "@/features/goals/intake-goal-projection";
import { FinalLookHeading } from "./final-look-heading";
import {
  IntakeReceiptStamp,
  IntakePreviewChangeRow,
  IntakePreviewSummary,
} from "./intake-preview-summary";
import {
  IntakeSectionContext,
  MedicationSectionDescription,
} from "./intake-section-context";
import { priorMedicationIntake } from "../lib/intake-context";
import { IntakeQuantityShortcuts } from "./intake-quantity-shortcuts";
import { IntakeAmountField } from "./intake-amount-field";
import { IntakeTimingSection } from "./intake-date-time-fields";
import { reminderDraftKey } from "../lib/intake-reminders";
import { useIntakeTiming } from "./use-intake-timing";
import { SecondaryIntakeButton } from "@/components/buttons/secondary-intake-button";
import { toast } from "@/features/notifications/journal-toast";
import {
  intakeNotificationSnapshot,
  medicationNotificationSnapshot,
  savedNotificationRecord,
} from "@/features/notifications/lib/notification-change-preview";
import {
  getMedicationType,
  medicationQuantityControls,
} from "@/features/medications/lib/medication-types";
import { useJournal } from "@/providers/journal-provider";
import { usePersistentDraft } from "@/providers/journal-drafts";
import {
  intakeDraftDisplayTime,
  intakeDraftTimestamp,
  isIntakeFormDraft,
  newIntakeFormDraft,
} from "../lib/intake-form-draft";
import {
  dayKey,
  dayIntakes,
  doseMg,
  formatDay,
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

import { DialogSubsection, DialogSubsectionHeader } from "@/components/dialogs/dialog-subsection";
import checkStyles from "@/features/check-ins/daily-check-in.module.css";
import styles from "./intake-form.module.css";

/** An intake ID selects edit mode. Historical and reminder entry points keep
 * independent draft keys, while all entry points can use the shared time pin.
 */
export function IntakeForm({
  intake,
  initialReview,
  initialDay,
  reminder,
  onSaved,
  onDelete,
  deletionSnapshot,
}: {
  initialReview?: "reset" | "delete";
  intake?: Intake;
  initialDay?: string;
  reminder?: { medicationId: string; day: string };
  onSaved: () => void;
  onDelete?: IntakeDeletionActions;
  deletionSnapshot?: AppData;
}) {
  const { data: liveData, mutate, busy, derived, now, refresh } = useJournal();
  const data = deletionSnapshot ?? liveData;
  const formId = useId();
  const submitPending = useRef(false);
  const medications = useMemo(
    () =>
      data!.medications.filter(
        (m) => !m.archived || m.id === intake?.medicationId,
      ),
    [data, intake?.medicationId],
  );
  // Sorting choices never selects a medication for a fresh draft.
  const medicationOptions = sortMedicationsByUsage(
    medications,
    data!.intakes,
    derived?.medicationUsage,
  );
  const timezone = data!.settings.timezone;
  const reminderMedication = reminder
    ? medications.find((m) => m.id === reminder.medicationId)
    : undefined;
  const draft = usePersistentDraft(
    intake
      ? `intake:edit:${intake.id}`
      : reminder
        ? reminderDraftKey(reminder.medicationId, reminder.day)
        : `intake:new:${initialDay ?? "today"}`,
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
  const [timingResetting, setTimingResetting] = useState(false);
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
  const setQuantity = (value: string) =>
    draft.setValue((current) => ({ ...current, quantity: value }));
  const [error, setError] = useState<DialogIssue | null>(null);
  const reset = () => {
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
  const medication = medications.find((m) => m.id === medicationId);
  const fallbackIntake =
    intake?.medicationId === medicationId ? intake : undefined;
  const strength = medication?.strengthMg ?? fallbackIntake?.strengthMg ?? 0;
  const medicationForm = medication?.form ?? fallbackIntake?.medicationForm;
  const logging = useIntakeRule(
    data!, medicationId, medicationForm, intake, contextTime, timing.followsClock, now,
  );
  const { applicable, governing } = logging;
  // A rule may refer to another medication of the same type or category.
  // Never label the intake currently being edited as its own previous log.
  const priorLog = logging.ownAnchor ? previousIntake : logging.prior?.entry ?? previousIntake;
  const locked = logging.blocked && !logging.unlocked;
  const type = getMedicationType(medicationForm);
  const { increment, presets: fallbackPresets } = medicationQuantityControls(
    medicationForm,
    medication?.name ?? fallbackIntake?.medicationName,
  );
  const presets = intakeQuantityShortcuts(
    medicationId,
    data!.intakes,
    medication?.defaultQuantity,
    fallbackPresets,
    derived
      ? (derived.intakePreferences[medicationId]?.quantities ?? [])
      : undefined,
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
  );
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
    const next = stepEditableIntakeQuantity(editorQuantity, delta);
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
    if (!belongsTo || !medicationId) return { count: 0, totalMg: 0 };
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
  const receiptDate = takenAt.slice(0, 10);
  let previewHint: string;
  if (!medication && !fallbackIntake) {
    previewHint = "Choose a medication to see the entry you’ll save.";
  } else if (!validQuantity) {
    previewHint = "Enter the amount you took to see the dose on your card.";
  } else if (!belongsTo) {
    previewHint =
      "Set the date and time you took this dose to see it on your card.";
  } else if (route === undefined) {
    previewHint = "Choose how you took this medication to complete your card.";
  } else if (intake && intake.medicationId !== medicationId) {
    previewHint =
      "Saving replaces the original intake. The dose moves to this medication’s total and counts just once.";
  } else if (intake) {
    previewHint =
      "Saving updates the entry you opened. This dose counts just once. Your day’s total uses the revised amount.";
  } else {
    previewHint =
      "Saving adds one intake to your log. The total above includes this dose. The time you chose sets which day it counts toward.";
  }

  const draftMedicationName = medication?.name ?? fallbackIntake?.medicationName;
  const footerActions = (
    <DraftResetFooter
      initialReview={initialReview}
      saveLabel={intake ? "Save Edits" : "Save Intake"}
      resetTitle={draftMedicationName ? `Reset the intake draft for ${draftMedicationName}?` : "Reset this new intake draft?"}
      resetDescription={intake
        ? "Discard your edits and reopen the saved intake in the form. Keep Editing lets you continue with the changes you’ve made."
        : "Clear this unfinished dose and start a fresh intake. Keep Editing lets you continue from the current draft."}
      resetDetail={[
        intake
          ? "The medication, amount, route and time return to the values on the saved intake."
          : reminderMedication
            ? `The form returns to ${reminderMedication.name} with its usual amount selected.`
            : "The medication, amount and route clear so you can start a new intake.",
        timing.pinned &&
          "Reset also releases the date and time pinned across both intake forms.",
      ]
        .filter(Boolean)
        .join(" ")}
      keptDetail="Previously logged doses still count toward your daily totals. Your medication settings stay saved."
      draft={draftFeedback}
      canReset={draftFeedback.hasDraft || timing.followingCurrentTime}
      busy={busy || timingResetting}
      onReset={reset}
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
          caption="Medication"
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
    if (busy || timingResetting || submitPending.current) return;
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
            "Enter an amount from 0.01 to 10000 with at most two decimal places. Use a comma or dot for decimals.",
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
      const selectedAt = Date.parse(timestamp);
      const conflicts = sameIntakeTiming(intake, medicationId, selectedAt)
        ? []
        : assessTiming(applicable, selectedAt).conflicts;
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
      submitPending.current = true;
      const saved = await mutate(
        intake ? `intakes/${intake.id}` : "intakes",
        {
          medicationId,
          quantity: amount,
          route,
          takenAt: timestamp,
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
      const savedDay = dayKey(timestamp, timezone);
      const savedId =
        saved.intakeChange?.id ??
        saved.entityId ??
        (intake && saved.data.intakes.some((entry) => entry.id === intake.id)
          ? intake.id
          : undefined);
      const savedEntry = savedNotificationRecord(
        data!.intakes,
        saved.data.intakes,
        savedId,
      );
      // A medication switch replaces the original record atomically. Its new ID,
      // receipt and notification all belong to the newly created intake.
      const previousEntry = saved.intakeChange?.before ?? intake;
      const updated = Boolean(
        previousEntry && savedEntry?.id === previousEntry.id,
      );
      const replaced = Boolean(previousEntry && !updated && savedEntry);
      const beforePreview = updated
        ? intakeNotificationSnapshot(
            previousEntry!,
            data!.medications.find(
              (item) => item.id === previousEntry!.medicationId,
            ),
            timezone,
          )
        : undefined;
      const dayHref = `/history/${savedDay}${savedId ? `?intake=${encodeURIComponent(savedId)}` : ""}`;
      toast.success(
        updated
          ? "Your entry is updated and back in place."
          : "Intake saved. A little more awareness, nicely logged.",
        {
          journalScope: saved.notificationScope,
          heading: updated ? "Intake updated" : "Intake saved",
          ...(saved.unchanged
            ? { variant: "unchanged" as const }
            : !updated
              ? { variant: "intake-saved" as const }
              : {}),
          details: {
            ...(savedEntry
              ? {
                  preview: {
                    ...(beforePreview ? { before: beforePreview } : {}),
                    ...(updated
                      ? {
                          medicationChanged:
                            previousEntry!.medicationId !==
                            savedEntry.medicationId,
                        }
                      : {}),
                    after: intakeNotificationSnapshot(
                      savedEntry,
                      saved.data.medications.find(
                        (item) => item.id === savedEntry.medicationId,
                      ),
                      saved.data.settings.timezone,
                      totalsForDay(saved.data, dayKey(savedEntry.takenAt, saved.data.settings.timezone))
                        .find((total) => total.medicationId === savedEntry.medicationId),
                    ),
                  },
                }
              : {}),
            ...(!savedEntry
              ? {
                  paragraphs: [
                    "Your intake was saved. Open Entry to review its current values.",
                  ],
                }
              : {}),
            links: [
              { label: "View Entry", href: dayHref },
              {
                label: "Medication",
                href: `/medications?medication=${encodeURIComponent(medicationId)}`,
              },
            ],
            footer: replaced
              ? "New medication, new entry. Undo restores the original intake and removes this replacement."
              : updated
                ? "Undo restores the previous saved values. Your other entries stay as they are."
                : "Undo removes only this new entry. Your other entries stay as they are.",
          },
          ...(saved.undo
            ? {
                undo: {
                  label: updated
                    ? "Undo Edit"
                    : replaced
                      ? "Undo Replacement"
                      : "Undo Intake",
                  onUndo: saved.undo,
                  receipt: saved.receipt,
                },
              }
            : {}),
        },
      );
      draft.clearDraft();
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

  const launchFace = intakeLaunchFace(data!.medications);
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
    >
      <fieldset
        disabled={busy}
        className="flex min-w-0 flex-col gap-[var(--form-row-gap)]"
      >
        <DialogSubsection
          caption="Medication"
          headingId={`${formId}-medication-heading`}
          context="Dose & route"
          description={
            <MedicationSectionDescription
              previous={previousIntake}
              takenAt={contextTime}
              timeZone={timezone}
            />
          }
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
              <div className="form-field min-w-0">
                <Label htmlFor="intake-medication">Medication</Label>
                <IntakeMedicationSelect
                  medications={medicationOptions}
                  value={medicationId}
                  fallbackIntake={fallbackIntake}
                  onValueChange={(value) => {
                    if (error?.jump?.selector === "#intake-medication")
                      setError(null);
                    draft.setValue((current) => ({
                      ...current,
                      medicationId: value,
                      route:
                        !intake && value !== current.medicationId
                          ? ((!current.medicationId
                              ? current.route
                              : undefined) ?? preferredRoute(value))
                          : current.route,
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
                {governing && (
                  <p className={timingStyles.selection}>
                    <Link href={"/timing-rules/" + governing.id} onClick={onSaved}>
                      {intervalText(governing.minutes)} logging interval
                    </Link>
                    <span>· {ruleLabel(governing, data!.medications)}</span>
                  </p>
                )}
              </div>
              <div className="form-field min-w-0">
                <Label htmlFor="intake-route">Intake route</Label>
                <IntakeRouteSelect
                  value={route}
                  routes={sortIntakeRoutesByUsage(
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
                    draft.setValue((current) => ({ ...current, route: value }));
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
          dayEntryCount={dayEntries.length}
          headingId={`${formId}-timing-heading`}
          trackingDay={belongsTo}
          savedDay={intake ? dayKey(intake.takenAt, timezone) : undefined}
          context={
            <IntakeSectionContext
              kind="timing"
              medicationName={draftMedicationName}
              info={logging.blocked && governing ? (
                <LockMessage
                  rule={governing}
                  subjectName={ruleLabel(governing, data!.medications)}
                  medicationIcon={medication?.icon}
                  beforeNext={logging.beforeNext}
                  unlocked={logging.unlocked}
                />
              ) : undefined}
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
          onResettingChange={setTimingResetting}
          timezone={timezone}
          disabled={busy}
        />
      </fieldset>

      <div className={styles.closingRegion}>
        <div
          className={`${checkStyles.sectionDivider} ${styles.previewDivider}`}
          role="separator"
        />
        <DialogSubsection
          recap
          caption="Dose Receipt"
          context={intake ? "Revision" : "New entry"}
          headingId={`${formId}-receipt`}
          detail={
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock size={14} aria-hidden="true" />
              {previewTime ? (
                <time
                  dateTime={previewTime}
                  title={`${formatDay(receiptDate)} · ${timezone}`}
                >
                  {formatDay(receiptDate, { month: undefined, day: undefined })}
                  {" · "}
                  {takenAt.slice(11, 16)}
                </time>
              ) : (
                "Time pending"
              )}
            </span>
          }
          description={
            intake
              ? "Review the revised card before saving. The totals below already account for the entry you opened."
              : "This is how the dose will appear in your log. Check the card and see how it changes the day’s total before saving."
          }
        >
          <div className={styles.receiptBody}>
            <section
              className={styles.preview}
              data-final-look-section
              data-preview-empty={!hasPreview || undefined}
              aria-labelledby="intake-preview-title"
            >
              <FinalLookHeading
                id="intake-preview-title"
                showIcon
                receiptGlow
                motion={false}
                color={getMedicationColor(medication?.color ?? "tw-mauve-400")}
              />
              {belongsTo && (medication || fallbackIntake) && (
                <IntakePreviewSummary
                  newIntake={
                    !intake && medication
                      ? { medication, savedTotalMg: otherIntakes.totalMg }
                      : undefined
                  }
                  medicationName={
                    medication?.name ?? fallbackIntake!.medicationName
                  }
                  count={includingDraftCount}
                  totalMg={includingDraftMg}
                  trackingDay={belongsTo}
                  isToday={belongsTo === dayKey(now ?? new Date(), timezone)}
                />
              )}
              {belongsTo &&
              validQuantity &&
              effectiveQuantity !== null &&
              route !== undefined &&
              (medication || fallbackIntake) ? (
                <IntakeReceiptCard
                  before={
                    fallbackIntake
                      ? intakeNotificationSnapshot(fallbackIntake, medication, timezone)
                      : undefined
                  }
                  medicationChanged={false}
                  after={{
                    kind: "intake",
                    name: medication?.name ?? fallbackIntake!.medicationName,
                    medication: medication
                      ? medicationNotificationSnapshot(medication)
                      : undefined,
                    strengthMg: strength,
                    quantity: effectiveQuantity,
                    form: medicationForm,
                    route,
                    takenAt: previewTime,
                    timeZone: timezone,
                  }}
                />
              ) : (
                <IntakePreviewSkeleton />
              )}
            </section>
            {hasPreview &&
              includingDraftCount !== null &&
              includingDraftMg !== null && (
                <IntakePreviewChangeRow
                  priorCount={otherIntakes.count}
                  projectedCount={includingDraftCount}
                  priorMg={otherIntakes.totalMg}
                  projectedMg={includingDraftMg}
                />
              )}
            <p
              id={previewHintId}
              className={
                hasPreview
                  ? `${styles.footerCaption} ${styles.savePreviewHint}`
                  : styles.previewHint
              }
            >
              <IntakeReceiptStamp />
              <span className={hasPreview ? styles.saveCaption : undefined}>
                {previewHint}
              </span>
            </p>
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
          {priorLog && (
            <TimingReadout
              entry={priorLog}
              icon={data?.medications.find((item) => item.id === priorLog.medicationId)?.icon}
              now={logging.clock}
              zone={timezone}
            />
          )}
          {logging.blocked && governing && (
            <LockHint
              id={formId + "-lock"}
              rule={governing}
              subjectName={ruleLabel(governing, data!.medications)}
              medicationIcon={medication?.icon}
              beforeNext={logging.beforeNext}
              unlocked={logging.unlocked}
              disabled={busy || timingResetting}
              onUnlock={logging.unlock}
            />
          )}
          <IntakeSaveButton
            action={intake ? "edit" : "create"}
            face={launchFace}
            describedBy={logging.blocked ? formId + "-lock" : previewHintId}
            disabled={busy || timingResetting || locked}
            pending={busy}
          />
          {footerActions}
        </div>
      </div>
    </form>
  );
}
