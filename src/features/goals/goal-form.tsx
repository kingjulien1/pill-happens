"use client";

import { NoteReferenceLinks } from "@/features/journal/note-references";
import {
  goalHref,
  goalLimit,
  goalPlanKey,
  goalUnit,
  unitLabel,
  type GoalUnit,
} from "./lib/goal-target";
import { sortMedicationsByUsage } from "@/features/medications/lib/medication-usage";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { SecondaryIntakeButton } from "@/components/buttons/secondary-intake-button";
import { intakeLaunchFace } from "@/lib/design/today-control-paint";
import { DraftResetFooter } from "@/components/dialogs/draft-reset-footer";
import { Check, Layers2, Pill } from "lucide-react";
import styles from "./goal-form.module.css";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import {
  correctedIssueField,
  DialogErrorPanel,
  fieldIssue,
  nativeDialogIssue,
  type DialogIssue,
} from "@/components/dialogs/dialog-error-panel";
import dialogButtonStyles from "@/components/buttons/dialog-primary-button.module.css";
import { sameDraftRevision } from "@/lib/journal-drafts";
import {
  ChoiceMenuHeader,
  ChoiceOptionContent,
} from "@/components/ui/choice-menu";
import { MedicationIndicatorMark } from "@/features/medications/medication-indicator-mark";
import { getMedicationIndicatorKinds } from "@/features/medications/medication-indicator";
import { MedicationIcon } from "@/features/medications/medication-icon";
import {
  getMedicationCategories,
  MEDICATION_CATEGORY_VALUES,
  MEDICATION_CATEGORIES,
  getMedicationCategory,
  type MedicationCategory,
} from "@/features/medications/lib/medication-categories";
import { toast } from "@/features/notifications/journal-toast";
import {
  goalNotificationSnapshot,
  savedNotificationRecord,
} from "@/features/notifications/lib/notification-change-preview";
import { useJournalState } from "@/providers/journal-provider";
import {
  DraftStatus,
  useJournalWorkspace,
  usePersistentDraft,
} from "@/providers/journal-drafts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { dayKey, formatDose, isValidDayKey, type Goal } from "@/lib/domain";

const inputClass = "h-11 rounded-xl px-3 text-base md:text-sm";

const selectClass =
  "h-11 w-full rounded-xl px-3 text-base md:text-sm data-[size=default]:h-11";

type GoalDraft = {
  scope?: "medication" | "class";
  category?: MedicationCategory;
  unit?: GoalUnit;
  pace?: "open" | "dated";
  medicationId: string;
  limit: string;
  startsOn: string;
  endsOn: string;
  note: string;
};

function isGoalDraft(value: unknown): value is GoalDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Record<string, unknown>;
  return (
    ["medicationId", "limit", "startsOn", "endsOn"].every(
      (key) => typeof draft[key] === "string" && draft[key].length <= 256,
    ) &&
    (draft.scope === undefined ||
      draft.scope === "medication" ||
      draft.scope === "class") &&
    (draft.unit === undefined ||
      draft.unit === "mg" ||
      draft.unit === "intakes") &&
    (draft.category === undefined ||
      MEDICATION_CATEGORY_VALUES.includes(
        draft.category as MedicationCategory,
      )) &&
    (draft.pace === undefined ||
      draft.pace === "open" ||
      draft.pace === "dated") &&
    typeof draft.note === "string" &&
    draft.note.length <= 2000
  );
}

const goalScopes = [
  { value: "medication", label: "One medication", icon: Pill },
  { value: "class", label: "Medication class", icon: Layers2 },
] as const;

const goalOptionClass =
  "min-h-10 rounded-xl border border-border bg-muted/30 px-2 text-sm font-semibold aria-pressed:border-primary aria-pressed:bg-primary/15 disabled:cursor-default";

/** In the editor, keep each selector and its dependent fields on one surface. */
function GoalFields({
  editing,
  caption,
  choices,
  children,
}: {
  editing: boolean;
  caption: string;
  choices: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <DialogSubsection caption={caption}>
        {choices}
        {editing && children}
      </DialogSubsection>
      {!editing && children}
    </>
  );
}

export function GoalForm({
  onSaved,
  draftKey,
  checkpointId,
  editingGoal,
}: {
  onSaved: (planKey: string) => void;
  draftKey: string;
  checkpointId?: string;
  editingGoal?: Goal;
}) {
  const { data, mutate, busy, derived } = useJournalState();
  const { store } = useJournalWorkspace();
  const id = useId();
  const medications =
    data?.medications.filter(
      (medication) =>
        !medication.archived || medication.id === editingGoal?.medicationId,
    ) ?? [];
  const medicationOptions = sortMedicationsByUsage(
    medications,
    data?.intakes ?? [],
    derived?.medicationUsage,
  );
  const checkpoint = data?.goals.find((g) => g.id === checkpointId);
  const source = editingGoal ?? checkpoint;
  const fixed = !!checkpoint || medications.some((m) => m.id === checkpointId);
  const freshGoal = (): GoalDraft => ({
    scope:
      source?.category || (!source && !checkpointId && !medications.length)
        ? "class"
        : "medication",
    category: source?.category,
    unit: source ? goalUnit(source) : medications.length ? "mg" : "intakes",
    medicationId:
      source?.medicationId ??
      (source ? undefined : checkpointId) ??
      medications[0]?.id ??
      "",
    limit: editingGoal ? String(goalLimit(editingGoal)) : "",
    startsOn:
      editingGoal?.startsOn ??
      dayKey(new Date(), data?.settings.timezone ?? "Europe/Vienna"),
    endsOn: editingGoal?.endsOn ?? "",
    note: editingGoal?.note ?? "",
  });
  const draft = usePersistentDraft(draftKey, freshGoal, isGoalDraft);
  const {
    medicationId,
    limit,
    startsOn,
    note,
    scope = "medication",
    category,
    unit = "mg",
  } = draft.value;
  const dated = draft.value.pace
    ? draft.value.pace === "dated"
    : Boolean(draft.value.endsOn);
  const endsOn = dated ? draft.value.endsOn : "";
  const setField = (key: Exclude<keyof GoalDraft, "pace">, value: string) =>
    draft.setValue((current) => ({ ...current, [key]: value }));
  const setMedicationId = (value: string) => setField("medicationId", value);
  const setLimit = (value: string) => setField("limit", value);
  const setStartsOn = (value: string) => setField("startsOn", value);
  const setEndsOn = (value: string) => setField("endsOn", value);
  const setNote = (value: string) => setField("note", value);
  const [error, setError] = useState<DialogIssue | null>(null);
  const selectedMedication = medications.find(
    (medication) => medication.id === medicationId,
  );

  const classGoal = scope === "class";
  const name =
    classGoal && category
      ? getMedicationCategory(category).label
      : selectedMedication?.name;
  const memberNames =
    classGoal && category
      ? (data?.medications
          .filter((m) => getMedicationCategories(m).includes(category))
          .map((m) => m.name) ?? [])
      : [];
  const categoryHint = !memberNames.length
    ? "No medications have this label yet. Assign it in your medication library to include their logs."
    : memberNames.slice(0, 5).join(", ") +
      (memberNames.length > 5 ? ` and ${memberNames.length - 5} more` : "");
  const reset = () => {
    draft.resetDraft(freshGoal());
    setError(null);
  };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const maximum = Number(limit);
    if (classGoal ? !category : !selectedMedication) {
      setError(
        fieldIssue(
          classGoal
            ? "Choose a medication class."
            : "Choose a medication in your rotation.",
          `#${CSS.escape(id)}-medication`,
          classGoal ? "Choose class" : "Choose medication",
        ),
      );
      return;
    }
    if (
      !limit.trim() ||
      !Number.isFinite(maximum) ||
      maximum < 0 ||
      (unit === "intakes" && !Number.isInteger(maximum))
    ) {
      setError(
        fieldIssue(
          unit === "intakes"
            ? "Enter a whole number of intakes, zero or more."
            : "Enter a daily maximum of zero or more.",
          '[name="dailyLimit"]',
          "Edit daily maximum",
        ),
      );
      return;
    }
    if (!isValidDayKey(startsOn) || (dated && !isValidDayKey(endsOn))) {
      setError(
        fieldIssue(
          "Choose valid start and end dates.",
          !isValidDayKey(startsOn) ? '[name="startsOn"]' : '[name="endsOn"]',
          "Review dates",
        ),
      );
      return;
    }
    if (endsOn && endsOn < startsOn) {
      setError(
        fieldIssue(
          "The end date must be on or after the start date.",
          '[name="endsOn"]',
          "Edit end date",
        ),
      );
      return;
    }
    const nativeIssue = nativeDialogIssue(event.currentTarget);
    if (nativeIssue) {
      setError(nativeIssue);
      return;
    }
    try {
      const target = classGoal && category ? { category } : { medicationId };
      const amount =
        unit === "mg"
          ? { dailyLimitMg: maximum }
          : { dailyLimitIntakes: maximum };
      const planKey = goalPlanKey({ ...target, ...amount });
      const submitted = store.getSnapshot().drafts[draftKey];
      const saved = await mutate(
        editingGoal ? `goals/${encodeURIComponent(editingGoal.id)}` : "goals",
        {
          ...target,
          ...amount,
          startsOn,
          endsOn: endsOn || null,
          note: note.trim(),
        },
        editingGoal ? "PUT" : "POST",
      );
      const savedGoal = savedNotificationRecord(
        data?.goals ?? [],
        saved.data.goals,
        saved.entityId ?? editingGoal?.id,
      );
      store.synchronize();
      if (sameDraftRevision(submitted, store.getSnapshot().drafts[draftKey]))
        draft.clearDraft();
      toast.success(
        editingGoal
          ? "Your goal has been updated."
          : "Your goal has been saved.",
        {
          journalScope: saved.notificationScope,
          ...(saved.unchanged ? { variant: "unchanged" as const } : {}),
          heading: editingGoal ? "Goal updated." : "Daily maximum saved.",
          details: {
            ...(savedGoal
              ? {
                  preview: {
                    ...(editingGoal
                      ? {
                          before: goalNotificationSnapshot(
                            editingGoal,
                            data?.medications.find(
                              (m) => m.id === editingGoal.medicationId,
                            ),
                          ),
                        }
                      : {}),
                    ...(editingGoal && editingGoal.note !== savedGoal.note
                      ? { goalNoteChanged: true }
                      : {}),
                    after: goalNotificationSnapshot(
                      savedGoal,
                      saved.data.medications.find(
                        (item) => item.id === savedGoal.medicationId,
                      ),
                    ),
                  },
                }
              : {}),
            paragraphs: [
              `Your daily goal for ${name} is ${formatDose(maximum)} ${unitLabel(unit, maximum)}. See the projection below Final Look, or follow your totals in Goal Check-In and your goal chart.`,
              editingGoal
                ? "The revised checkpoint now applies to its date range."
                : "New checkpoints replace earlier ones for the same goal and unit from the date you choose.",
            ],
            facts: [
              {
                label: classGoal ? "Medication class" : "Medication",
                value: name ?? "Medication",
              },
              {
                label: "Daily Maximum",
                value: `${formatDose(maximum)} ${unitLabel(unit, maximum)}`,
              },
              { label: "Starts", value: startsOn },
              { label: "Ends", value: endsOn || "Open-ended" },
            ],
            links: [
              {
                label: "Review goal",
                href: goalHref(planKey),
              },
              { label: "Daily Log", href: "/" },
            ],
            footer: editingGoal
              ? "Undo restores the previous values for this checkpoint."
              : "Undo removes only this newly saved goal.",
          },
          ...(saved.undo
            ? {
                undo: {
                  label: "Undo Goal",
                  onUndo: saved.undo,
                  receipt: saved.receipt,
                },
              }
            : {}),
        },
      );
      onSaved(planKey);
    } catch (cause) {
      setError({
        message:
          cause instanceof Error
            ? cause.message
            : "Try saving your goal again.",
      });
    }
  }

  return (
    <form
      noValidate
      onSubmit={save}
      onChange={(event) => {
        if (correctedIssueField(error, event.target)) setError(null);
      }}
      className={
        editingGoal
          ? `flex flex-col gap-4 ${styles.editor}`
          : "flex flex-col gap-4"
      }
    >
      <div
        data-dialog-panel
        className="rounded-xl border border-primary/10 bg-primary/5 p-3.5 text-xs leading-relaxed text-muted-foreground"
      >
        {editingGoal
          ? "Changes apply to this checkpoint and its dates in your chart and check-ins. To set a new target going forward, use Add a checkpoint."
          : "Preview your daily total below Final Look and review it in your evening check-in. When you choose another checkpoint, your earlier goal stays in the chart."}
      </div>

      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-4">
        <GoalFields
          editing={Boolean(editingGoal)}
          caption="What are you tracking?"
          choices={
            <fieldset disabled={fixed} className="space-y-2">
              <legend className="sr-only">What are you tracking?</legend>
              <div
                className={
                  editingGoal ? styles.scopeChoices : "grid grid-cols-2 gap-2"
                }
              >
                {goalScopes.map(({ value: option, label, icon: Icon }) => (
                  <button
                    key={option}
                    type="button"
                    disabled={option === "medication" && !medications.length}
                    aria-pressed={scope === option}
                    className={goalOptionClass}
                    onClick={() => {
                      if (option !== scope) {
                        draft.setValue((current) => ({
                          ...current,
                          scope: option,
                          unit: option === "class" ? "intakes" : "mg",
                          limit: "",
                        }));
                        setError(null);
                      }
                    }}
                  >
                    {editingGoal && <Icon aria-hidden="true" />} {label}
                  </button>
                ))}
              </div>
            </fieldset>
          }
        >
          {classGoal ? (
            <div className="space-y-2">
              <Label htmlFor={`${id}-medication`}>Medication class</Label>
              <Select
                value={category ?? null}
                disabled={busy || fixed}
                onValueChange={(value) => {
                  const found = MEDICATION_CATEGORIES.find(
                    (c) => c.value === value,
                  );
                  if (found) {
                    draft.setValue((current) => ({
                      ...current,
                      category: found.value,
                    }));
                    setError(null);
                  }
                }}
              >
                <SelectTrigger id={`${id}-medication`} className={selectClass}>
                  <SelectValue placeholder="Choose a class">
                    {category && getMedicationCategory(category).label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {MEDICATION_CATEGORIES.map((item) => (
                    <SelectItem
                      key={item.value}
                      value={item.value}
                      label={item.label}
                    >
                      <MedicationIndicatorMark
                        kind={item.value}
                        size={18}
                        aria-hidden="true"
                      />
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {category && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  <strong>{memberNames.length ? "Included · " : ""}</strong>
                  {categoryHint}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor={`${id}-medication`}>Medication</Label>
              <Select
                name="medicationId"
                value={medicationId || null}
                highlightItemOnHover={false}
                onValueChange={(value) => {
                  if (value) {
                    setMedicationId(value);
                    if (
                      error?.jump?.selector === `#${CSS.escape(id)}-medication`
                    )
                      setError(null);
                  }
                }}
                disabled={busy || medications.length === 0 || fixed}
                required
              >
                <SelectTrigger id={`${id}-medication`} className={selectClass}>
                  <SelectValue placeholder="Choose a medication">
                    {selectedMedication ? (
                      <>
                        <MedicationIcon
                          icon={selectedMedication.icon}
                          rotation={selectedMedication.iconRotation}
                          color={selectedMedication.color}
                          small
                          className="size-5 rounded-md"
                        />
                        <span className="flex min-w-0 flex-1 items-center gap-1.5">
                          <span
                            className="min-w-0 truncate"
                            title={selectedMedication.name}
                          >
                            {selectedMedication.name}
                          </span>
                          <span className="shrink-0 text-xs">
                            · {formatDose(selectedMedication.strengthMg)} mg
                          </span>
                          {getMedicationIndicatorKinds(selectedMedication).map(
                            (kind) => (
                              <MedicationIndicatorMark
                                key={kind}
                                kind={kind}
                                size={20}
                              />
                            ),
                          )}
                        </span>
                      </>
                    ) : null}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent
                  data-choice-menu="medication"
                  align="start"
                  alignItemWithTrigger={false}
                  sideOffset={6}
                >
                  <ChoiceMenuHeader
                    title="Medication"
                    count={medications.length}
                  />
                  {medicationOptions.map((medication) => {
                    const current = medicationId === medication.id;
                    return (
                      <SelectItem
                        key={medication.id}
                        value={medication.id}
                        label={`${medication.name} ${formatDose(medication.strengthMg)} mg`}
                        className="min-h-10 pl-2.5 pr-9 text-xs"
                        data-choice-option
                        data-current={current || undefined}
                      >
                        <ChoiceOptionContent
                          current={current}
                          currentLabel="This goal"
                          icon={
                            <MedicationIcon
                              icon={medication.icon}
                              rotation={medication.iconRotation}
                              color={medication.color}
                              small
                              className="size-6 rounded-md"
                            />
                          }
                          label={
                            <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5">
                              <span>
                                {medication.name} ·{" "}
                                {formatDose(medication.strengthMg)} mg
                              </span>
                              {getMedicationIndicatorKinds(medication).map(
                                (kind) => (
                                  <MedicationIndicatorMark
                                    key={kind}
                                    kind={kind}
                                    size={20}
                                  />
                                ),
                              )}
                            </span>
                          }
                        />
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          )}
        </GoalFields>
        <GoalFields
          editing={Boolean(editingGoal)}
          caption="Measure progress in"
          choices={
            <fieldset disabled={fixed} className="space-y-2">
              <legend className="sr-only">Measure progress in</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["intakes", "mg"] as const).map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={goalOptionClass}
                    aria-pressed={unit === option}
                    onClick={() => {
                      if (option !== unit)
                        draft.setValue((current) => ({
                          ...current,
                          unit: option,
                          limit: "",
                        }));
                    }}
                  >
                    {editingGoal && unit === option && (
                      <Check aria-hidden="true" />
                    )}
                    {option === "intakes" ? "Intake count" : "Logged mg"}
                  </button>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {unit === "intakes"
                  ? "Counts the amount taken. A 2× entry adds 2, and a half adds 0.5."
                  : classGoal
                    ? "Adds the mg recorded for every matching intake. The sum does not convert between medications or compare their strengths."
                    : "Adds the recorded dose from every intake of this medication."}
              </p>
            </fieldset>
          }
        >
          <div className="space-y-2">
            <Label htmlFor={`${id}-limit`}>Daily maximum ({unit})</Label>
            <Input
              id={`${id}-limit`}
              name="dailyLimit"
              type="number"
              inputMode={unit === "intakes" ? "numeric" : "decimal"}
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
              min="0"
              max="100000"
              step={unit === "intakes" ? 1 : editingGoal ? "any" : "0.0001"}
              required
              placeholder="Your agreed daily target"
              className={inputClass}
            />
          </div>
        </GoalFields>
        <GoalFields
          editing={Boolean(editingGoal)}
          caption="Choose your pace"
          choices={
            <fieldset className="space-y-2">
              <legend className="sr-only">Choose your pace</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["open", "dated"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={dated === (mode === "dated")}
                    onClick={() =>
                      draft.setValue((current) => ({ ...current, pace: mode }))
                    }
                    className={goalOptionClass}
                  >
                    {editingGoal && dated === (mode === "dated") && (
                      <Check aria-hidden="true" />
                    )}
                    {mode === "open" ? "At my pace" : "Set an end date"}
                  </button>
                ))}
              </div>
            </fieldset>
          }
        >
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
            <div className="min-w-0 space-y-2">
              <Label htmlFor={`${id}-start`}>Starts On</Label>
              <Input
                id={`${id}-start`}
                name="startsOn"
                type="date"
                value={startsOn}
                onChange={(event) => setStartsOn(event.target.value)}
                required
                className={inputClass}
              />
            </div>
            {dated && (
              <div className="min-w-0 space-y-2">
                <Label htmlFor={`${id}-end`}>Ends On</Label>
                <Input
                  id={`${id}-end`}
                  name="endsOn"
                  type="date"
                  value={endsOn}
                  required
                  min={startsOn || undefined}
                  onChange={(event) => setEndsOn(event.target.value)}
                  className={inputClass}
                />
              </div>
            )}
          </div>
          <p className="-mt-2 text-xs leading-relaxed text-muted-foreground">
            Each tracking day starts at 06:00 in{" "}
            {data?.settings.timezone ?? "Europe/Vienna"}.{" "}
            {dated
              ? "The goal includes the end date you choose."
              : "This checkpoint stays open until you choose a new one."}
          </p>
        </GoalFields>
        <div className="space-y-2">
          <Label htmlFor={`${id}-note`}>
            A Note to Yourself{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </Label>
          <Textarea
            id={`${id}-note`}
            name="note"
            data-reference-day={startsOn}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="A reminder, intention, or note from your clinician…"
            maxLength={2000}
            rows={2}
            className="min-h-16 rounded-xl px-3 py-2 text-base md:text-sm"
          />
          <NoteReferenceLinks value={note} day={startsOn} />
        </div>
      </fieldset>

      {!classGoal &&
        medicationId &&
        !selectedMedication &&
        medications.length > 0 && (
          <p role="status" className="text-xs text-muted-foreground">
            Your draft medication is no longer active. Choose another to
            continue.
          </p>
        )}

      {error && (
        <DialogErrorPanel
          title={
            error.jump ? "Before you save this goal" : "Couldn’t save this goal"
          }
          {...error}
        />
      )}

      <div className={dialogButtonStyles.formFooter} data-draft-action-footer>
        <SecondaryIntakeButton
          face={intakeLaunchFace(data?.medications ?? [])}
          type="submit"
          disabled={busy}
          pending={busy}
        >
          {busy ? "Saving…" : editingGoal ? "Save Changes" : "Save Goal"}
        </SecondaryIntakeButton>
        {editingGoal ? (
          <DraftResetFooter
            draft={draft}
            saveLabel="Save Changes"
            resetTitle="Reset this goal draft?"
            resetDescription="Discard the edits made since this checkpoint was saved."
            resetDetail="Restore the saved target, daily maximum, dates and note."
            keptDetail="The saved checkpoint and its intake history stay in your journal."
            canReset={draft.hasDraft}
            busy={busy}
            onReset={reset}
          />
        ) : (
          <DraftStatus {...draft} onReset={busy ? undefined : reset} />
        )}
      </div>
    </form>
  );
}
