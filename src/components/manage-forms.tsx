"use client";

import {
  goalHref,
  goalLimit,
  goalPlanKey,
  goalUnit,
  unitLabel,
  type GoalUnit,
} from "@/lib/goal-target";
import { sortMedicationsByUsage } from "@/lib/medication-usage";

import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
  type Ref,
} from "react";
import { Flag } from "lucide-react";
import { SecondaryIntakeButton } from "@/components/secondary-intake-button";
import { intakeLaunchFace } from "@/lib/today-control-paint";
import { DialogSubsection } from "@/components/check-in-section";
import {
  correctedIssueField,
  DialogErrorPanel,
  fieldIssue,
  nativeDialogIssue,
  type DialogIssue,
} from "./dialog-error-panel";
import dialogButtonStyles from "./dialog-primary-button.module.css";
import { MedicationAppearanceFields } from "@/components/medication-appearance-fields";
import type { SymbolSourceFilter } from "@/lib/medication-symbol-browser";
import { MedicationActionButton } from "@/components/medication-action-button";
import { sameDraftRevision } from "@/lib/journal-drafts";
import {
  ChoiceMenuHeader,
  ChoiceOptionContent,
} from "@/components/choice-menu";
import { MedicationIndicatorMark } from "@/components/medication-indicator-mark";
import { getMedicationIndicatorKinds } from "@/components/medication-indicator";
import { MedicationTypeSelect } from "@/components/medication-type-select";
import { MedicationCategoryBadges } from "@/components/medication-category-badges";
import { MedicationClassificationField } from "@/components/medication-classification-field";
import { MedicationIcon } from "@/components/medication-icon";
import {
  isMedicationIcon,
  MEDICATION_COLORS,
} from "@/lib/medication-appearance";
import {
  getMedicationCategories,
  MEDICATION_CATEGORY_VALUES,
  MEDICATION_CATEGORIES,
  getMedicationCategory,
  type MedicationCategory,
  medicationCategoryFlags,
} from "@/lib/medication-categories";
import {
  getMedicationType,
  isMeteredMedicationType,
  MEDICATION_TYPES,
} from "@/lib/medication-types";
import { toast } from "@/components/ui/journal-toast";
import {
  goalNotificationSnapshot,
  medicationNotificationSnapshot,
  savedNotificationRecord,
} from "@/lib/notification-change-preview";
import { useJournal } from "@/components/journal-provider";
import {
  DraftStatus,
  useJournalWorkspace,
  usePersistentDraft,
} from "@/components/journal-drafts";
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
import {
  dayKey,
  formatDose,
  isValidDayKey,
  type Goal,
  type Medication,
} from "@/lib/domain";

const forms = MEDICATION_TYPES;

const inputClass = "h-11 rounded-xl px-3 text-base md:text-sm";
const selectClass =
  "h-11 w-full rounded-xl px-3 text-base md:text-sm data-[size=default]:h-11";
const iconError = "Choose an icon or enter one emoji.";

/** Native arrows keep fine saved decimals while using the requested increment. */
function medicationStepBase(value: string, increment: number, minimum: number) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < minimum) return increment;
  // Normalize binary modulo noise in the native step base, never in the value.
  const remainder = Number((amount % increment).toPrecision(12));
  return remainder >= minimum ? remainder : remainder + increment;
}

type MedicationDraft = {
  name: string;
  activeIngredient: string;
  categories: MedicationCategory[];
  strength: string;
  defaultQuantity: string;
  reminderTime?: string;
  form: Medication["form"];
  color: Medication["color"];
  icon: string;
  iconRotation: number;
  searchQuery: string;
  symbolSource?: SymbolSourceFilter;
  previewMotion?: boolean;
};

function medicationDefaults(medication?: Medication): MedicationDraft {
  return {
    name: medication?.name ?? "",
    activeIngredient: medication?.activeIngredient ?? "",
    categories: getMedicationCategories(medication),
    strength: medication ? String(medication.strengthMg) : "",
    defaultQuantity: String(medication?.defaultQuantity ?? 1),
    reminderTime: medication?.reminderTime ?? "",
    form: medication?.form ?? "tablet",
    color: medication?.color ?? "rose",
    icon: medication?.icon ?? "pill",
    iconRotation: medication?.iconRotation ?? 0,
    searchQuery: "",
    symbolSource: "all",
    previewMotion: true,
  };
}

function isMedicationDraft(value: unknown): value is MedicationDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Record<string, unknown>;
  return (
    typeof draft.name === "string" &&
    draft.name.length <= 80 &&
    typeof draft.activeIngredient === "string" &&
    draft.activeIngredient.length <= 160 &&
    Array.isArray(draft.categories) &&
    draft.categories.every((category) =>
      MEDICATION_CATEGORY_VALUES.includes(category),
    ) &&
    typeof draft.strength === "string" &&
    draft.strength.length <= 256 &&
    typeof draft.defaultQuantity === "string" &&
    draft.defaultQuantity.length <= 256 &&
    (draft.reminderTime === undefined ||
      draft.reminderTime === "" ||
      (typeof draft.reminderTime === "string" &&
        /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(draft.reminderTime))) &&
    forms.some((item) => item.value === draft.form) &&
    MEDICATION_COLORS.some((item) => item.value === draft.color) &&
    typeof draft.icon === "string" &&
    draft.icon.length <= 256 &&
    typeof draft.iconRotation === "number" &&
    Number.isFinite(draft.iconRotation) &&
    typeof draft.searchQuery === "string" &&
    draft.searchQuery.length <= 1000 &&
    (draft.symbolSource === undefined ||
      (typeof draft.symbolSource === "string" &&
        ["all", "icons", "emojis", "customs"].includes(draft.symbolSource))) &&
    (draft.previewMotion === undefined ||
      typeof draft.previewMotion === "boolean")
  );
}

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

export type MedicationFormControls = {
  draftKey: string;
  resetDraft: () => boolean;
};

export type MedicationDraftAvailability = {
  draftKey: string;
  hasDraft: boolean;
};

export function MedicationForm({
  medication,
  onSaved,
  controlsRef,
  onDraftAvailabilityChange,
}: {
  medication?: Medication;
  onSaved: () => void;
  controlsRef?: Ref<MedicationFormControls>;
  onDraftAvailabilityChange?: (state: MedicationDraftAvailability) => void;
}) {
  const { data, mutate, busy } = useJournal();
  const { store } = useJournalWorkspace();
  const saving = useRef(false);
  const id = useId();
  const draftKey = medication ? `med:edit:${medication.id}` : "med:new";
  const draft = usePersistentDraft(
    draftKey,
    () => medicationDefaults(medication),
    isMedicationDraft,
  );
  const {
    name,
    activeIngredient,
    categories,
    strength,
    defaultQuantity,
    reminderTime = medication?.reminderTime ?? "",
    form,
    color,
    icon,
    iconRotation,
    searchQuery,
    symbolSource,
    previewMotion,
  } = draft.value;
  const setField = <K extends keyof MedicationDraft>(
    key: K,
    value: MedicationDraft[K],
  ) => draft.setValue((current) => ({ ...current, [key]: value }));
  const setName = (value: string) => setField("name", value);
  const setActiveIngredient = (value: string) =>
    setField("activeIngredient", value);
  const setCategories = (value: MedicationCategory[]) =>
    setField("categories", value);
  const setStrength = (value: string) => setField("strength", value);
  const setDefaultQuantity = (value: string) =>
    setField("defaultQuantity", value);
  const setForm = (value: Medication["form"]) => setField("form", value);
  const setColor = (value: Medication["color"]) => setField("color", value);
  const setIcon = (value: string) => setField("icon", value);
  const { isBenzodiazepine, isOpioid } = medicationCategoryFlags(categories);
  const [error, setError] = useState<DialogIssue | null>(null);
  const [resetRevision, setResetRevision] = useState(0);
  const type = getMedicationType(form);
  const reset = () => {
    if (busy || !draft.hasDraft) return false;
    draft.resetDraft(medicationDefaults(medication));
    setError(null);
    setResetRevision((revision) => revision + 1);
    return true;
  };
  // Header controls use this form's live draft; they never create a second store.
  useImperativeHandle(controlsRef, () => ({ draftKey, resetDraft: reset }));
  useEffect(() => {
    onDraftAvailabilityChange?.({ draftKey, hasDraft: draft.hasDraft });
    return () => onDraftAvailabilityChange?.({ draftKey, hasDraft: false });
  }, [draftKey, draft.hasDraft, onDraftAvailabilityChange]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || saving.current) return;
    setError(null);
    const strengthMg = Number(strength);
    const quantity = Number(defaultQuantity);
    if (!name.trim()) {
      setError(
        fieldIssue("Enter a medication name.", '[name="name"]', "Edit name"),
      );
      return;
    }
    if (!Number.isFinite(strengthMg) || strengthMg <= 0) {
      setError(
        fieldIssue(
          "Enter a strength greater than zero.",
          '[name="strengthMg"]',
          "Edit strength",
        ),
      );
      return;
    }
    if (
      !Number.isFinite(quantity) ||
      quantity < 0.000001 ||
      quantity > 10_000
    ) {
      setError(
        fieldIssue(
          "Enter an intake amount between 0.000001 and 10,000.",
          '[name="defaultQuantity"]',
          "Edit intake amount",
        ),
      );
      return;
    }
    if (!isMedicationIcon(icon)) {
      setError(
        fieldIssue(
          iconError,
          '[data-medication-appearance] input[type="search"]',
          "Find an icon",
        ),
      );
      return;
    }
    const nativeIssue = nativeDialogIssue(event.currentTarget);
    if (nativeIssue) {
      setError(nativeIssue);
      return;
    }
    saving.current = true;
    const submitted = store.getSnapshot().drafts[draftKey];
    try {
      const beforePreview = medication
        ? {
            kind: "medication" as const,
            medication: medicationNotificationSnapshot(medication),
          }
        : undefined;
      const saved = await mutate(
        medication ? `medications/${medication.id}` : "medications",
        {
          name: name.trim(),
          activeIngredient: activeIngredient.trim(),
          categories,
          isBenzodiazepine,
          isOpioid,
          strengthMg,
          defaultQuantity: quantity,
          ...(reminderTime || medication?.reminderTime
            ? { reminderTime: reminderTime || null }
            : {}),
          form,
          color,
          icon,
          iconRotation,
        },
        medication ? "PATCH" : "POST",
      );
      const savedMedication = savedNotificationRecord(
        data?.medications ?? [],
        saved.data.medications,
        saved.entityId ?? medication?.id,
      );
      store.synchronize();
      if (sameDraftRevision(submitted, store.getSnapshot().drafts[draftKey])) {
        draft.clearDraft();
      }
      toast.success(medication ? "Medication updated." : "Medication added.", {
        journalScope: saved.notificationScope,
        ...(saved.unchanged ? { variant: "unchanged" as const } : {}),
        heading: medication ? "Medication updated." : "Medication added.",
        details: {
          ...(savedMedication
            ? {
                preview: {
                  ...(beforePreview ? { before: beforePreview } : {}),
                  after: {
                    kind: "medication" as const,
                    medication: medicationNotificationSnapshot(savedMedication),
                  },
                },
              }
            : {}),
          paragraphs: [
            medication
              ? "Your medication details are saved. Linked past intakes now use its current name, type and strength, so their doses and totals are recalculated too."
              : "This medication is ready to choose when you log an intake. Saving it to your library does not record a dose.",
            "The default quantity prefills new entries; quantities and times you have already logged stay as entered. Your chosen appearance helps you recognize it throughout the journal.",
          ],
          facts: [
            { label: "Medication", value: name.trim() },
            { label: "Strength", value: `${formatDose(strengthMg)} mg` },
            { label: "Default Amount", value: formatDose(quantity) },
            ...(reminderTime
              ? [{ label: "Reminder after", value: reminderTime }]
              : []),
            {
              label: "Active Ingredient",
              value: activeIngredient.trim() || "Not recorded",
            },
          ],
          links: [
            {
              label: "Medication Library",
              href: `/medications${saved.entityId || medication?.id ? `?medication=${encodeURIComponent(saved.entityId ?? medication!.id)}` : ""}`,
            },
            { label: "Log Intake", href: "/" },
          ],
          footer: medication
            ? "Undo restores the previous medication details and updates linked totals."
            : "Undo removes this addition while it has no linked entries or goals.",
        },
        ...(saved.undo
          ? {
              undo: {
                label: medication ? "Undo Edit" : "Undo Addition",
                onUndo: saved.undo,
                receipt: saved.receipt,
              },
            }
          : {}),
      });
      onSaved();
    } catch (cause) {
      setError({
        message:
          cause instanceof Error
            ? cause.message
            : "Try saving your medication again.",
      });
    } finally {
      saving.current = false;
    }
  }

  return (
    <form
      id={id}
      noValidate
      onSubmit={save}
      onChange={(event) => {
        if (correctedIssueField(error, event.target)) setError(null);
      }}
      className="flex min-w-0 flex-col gap-4"
    >
      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-4">
        <div
          className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(128px,1fr)] items-end gap-3"
          data-medication-identity-fields
        >
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor={`${id}-name`}>Medication Name</Label>
            <Input
              id={`${id}-name`}
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="As written on the packaging"
              required
              maxLength={80}
              autoComplete="off"
              className={inputClass}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor={`${id}-form`}>Type</Label>
            <MedicationTypeSelect
              id={`${id}-form`}
              value={form}
              onValueChange={setForm}
              disabled={busy}
            />
          </div>
        </div>

        <div
          className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(128px,1fr)] items-end gap-3"
          data-medication-classification-fields
        >
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor={`${id}-ingredient`}>
              Active Ingredient
              <span className="inline-flex items-center gap-1.5 font-normal text-muted-foreground">
                <span aria-hidden="true">·</span>
                optional
              </span>
            </Label>
            <Input
              id={`${id}-ingredient`}
              name="activeIngredient"
              value={activeIngredient}
              onChange={(event) => setActiveIngredient(event.target.value)}
              placeholder="e.g. Diazepam"
              maxLength={160}
              autoComplete="off"
              spellCheck={false}
              className={inputClass}
            />
          </div>
          <MedicationClassificationField
            id={`${id}-classification`}
            value={categories}
            onChange={setCategories}
            disabled={busy}
          />
        </div>

        <div className="-mt-2 empty:hidden" data-medication-category-summary>
          <MedicationCategoryBadges
            medication={{ categories }}
            maxGeneral={3}
            presentation="form"
          />
        </div>

        <div
          className="grid min-w-0 grid-cols-2 gap-3"
          data-medication-dose-fields
        >
          <div className="min-w-0 space-y-2">
            <Label htmlFor={`${id}-quantity`}>
              {type.units.charAt(0).toUpperCase() + type.units.slice(1)} per
              Intake
            </Label>
            <Input
              id={`${id}-quantity`}
              name="defaultQuantity"
              type="number"
              inputMode="decimal"
              value={defaultQuantity}
              onChange={(event) => setDefaultQuantity(event.target.value)}
              min={
                form === "tablet"
                  ? medicationStepBase(defaultQuantity, 0.5, 0.000001)
                  : 0.000001
              }
              max="10000"
              step={form === "tablet" ? 0.5 : "any"}
              required
              aria-describedby={`${id}-quantity-help`}
              className={inputClass}
            />
            <p
              id={`${id}-quantity-help`}
              className="text-[10px] leading-relaxed text-muted-foreground"
            >
              Prefills new entries.
            </p>
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor={`${id}-strength`}>
              {isMeteredMedicationType(form)
                ? "Strength (mg/pump)"
                : "Strength (mg)"}
            </Label>
            <Input
              id={`${id}-strength`}
              name="strengthMg"
              type="number"
              inputMode="decimal"
              value={strength}
              onChange={(event) => setStrength(event.target.value)}
              placeholder="e.g. 1"
              min={medicationStepBase(strength, 0.25, 0.0001)}
              max="100000"
              step="0.25"
              required
              aria-describedby={`${id}-strength-help`}
              className={inputClass}
            />
            <p
              id={`${id}-strength-help`}
              className="text-[10px] leading-relaxed text-muted-foreground"
            >
              Per {type.unit}, as packaged.
            </p>
          </div>
        </div>

        <div className="min-w-0 space-y-2">
          <Label htmlFor={`${id}-reminder`}>
            Intake reminder{" "}
            <span className="font-normal text-muted-foreground">
              · optional
            </span>
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id={`${id}-reminder`}
              name="reminderTime"
              type="time"
              value={reminderTime}
              aria-describedby={`${id}-reminder-help`}
              onChange={(event) => setField("reminderTime", event.target.value)}
              className={inputClass}
            />
            {reminderTime && (
              <button
                type="button"
                aria-label="Clear intake reminder"
                className="rounded-lg px-2 py-2 text-xs font-semibold text-muted-foreground underline underline-offset-2"
                onClick={() => setField("reminderTime", "")}
              >
                Clear
              </button>
            )}
          </div>
          <p
            id={`${id}-reminder-help`}
            className="text-xs leading-relaxed text-muted-foreground"
          >
            After this time, Today shows a reminder if you haven’t logged this
            medication. Your tracking day runs from 06:00 to 06:00 in{" "}
            {data?.settings.timezone ?? "Europe/Vienna"}.
          </p>
        </div>

        <MedicationAppearanceFields
          key={resetRevision}
          previewMotion={previewMotion ?? true}
          onPreviewMotionChange={(value) => setField("previewMotion", value)}
          symbolSource={symbolSource ?? "all"}
          onSymbolSourceChange={(value) => setField("symbolSource", value)}
          searchQuery={searchQuery}
          onSearchQueryChange={(value) => setField("searchQuery", value)}
          color={color}
          icon={icon}
          iconRotation={iconRotation}
          name={name}
          activeIngredient={activeIngredient}
          categories={categories}
          strength={strength}
          defaultQuantity={defaultQuantity}
          medicationType={form}
          isBenzodiazepine={isBenzodiazepine}
          isOpioid={isOpioid}
          onColorChange={setColor}
          onIconChange={(value) => {
            setIcon(value);
            if (isMedicationIcon(value)) {
              setError((issue) =>
                issue?.message === iconError ? null : issue,
              );
            }
          }}
        />
      </fieldset>

      {error && (
        <DialogErrorPanel
          title={
            error.jump
              ? "Check the medication details"
              : "Couldn’t save this medication"
          }
          {...error}
        />
      )}

      <div
        className={dialogButtonStyles.formFooter}
        data-medication-save-footer
        data-draft-action-footer
      >
        <MedicationActionButton
          intent="save"
          face={intakeLaunchFace(data?.medications ?? [])}
          type="submit"
          pending={busy}
          data-medication-submit
        />
        <DraftStatus {...draft} />
      </div>
    </form>
  );
}

const goalOptionClass =
  "min-h-10 rounded-xl border border-border bg-muted/30 px-2 text-sm font-semibold aria-pressed:border-primary aria-pressed:bg-primary/15 disabled:cursor-default";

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
  const { data, mutate, busy, derived } = useJournal();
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
      className="flex flex-col gap-4"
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
        <DialogSubsection caption="What are you tracking?">
        <fieldset disabled={fixed} className="space-y-2">
          <legend className="sr-only">
            What are you tracking?
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(["medication", "class"] as const).map((option) => (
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
                {option === "class" ? "Medication class" : "One medication"}
              </button>
            ))}
          </div>
        </fieldset>
        </DialogSubsection>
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
                  if (error?.jump?.selector === `#${CSS.escape(id)}-medication`)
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
        <DialogSubsection caption="Measure progress in">
        <fieldset disabled={fixed} className="space-y-2">
          <legend className="sr-only">
            Measure progress in
          </legend>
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
        </DialogSubsection>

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

        <DialogSubsection caption="Choose your pace">
        <fieldset className="space-y-2">
          <legend className="sr-only">
            Choose your pace
          </legend>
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
                {mode === "open" ? "At my pace" : "Set an end date"}
              </button>
            ))}
          </div>
        </fieldset>
        </DialogSubsection>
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
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="A reminder, intention, or note from your clinician…"
            maxLength={2000}
            rows={2}
            className="min-h-16 rounded-xl px-3 py-2 text-base md:text-sm"
          />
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
          icon={<Flag />}
          face={intakeLaunchFace(data?.medications ?? [])}
          type="submit"
          disabled={busy}
          pending={busy}
        >
          {busy ? "Saving…" : editingGoal ? "Save Changes" : "Save Goal"}
        </SecondaryIntakeButton>
        <DraftStatus {...draft} onReset={busy ? undefined : reset} />
      </div>
    </form>
  );
}
