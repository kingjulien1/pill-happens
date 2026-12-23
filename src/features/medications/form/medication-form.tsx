"use client";

import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
  type Ref,
} from "react";
import { intakeLaunchFace } from "@/lib/design/today-control-paint";
import {
  correctedIssueField,
  DialogErrorPanel,
  fieldIssue,
  nativeDialogIssue,
  type DialogIssue,
} from "@/components/dialogs/dialog-error-panel";
import dialogButtonStyles from "@/components/buttons/dialog-primary-button.module.css";
import { MedicationAppearanceFields } from "./medication-appearance-fields";
import type { SymbolSourceFilter } from "../lib/medication-symbol-browser";
import { MedicationActionButton } from "../medication-action-button";
import { sameDraftRevision } from "@/lib/journal-drafts";
import { MedicationTypeSelect } from "./medication-type-select";
import { MedicationCategoryBadges } from "../medication-category-badges";
import { MedicationClassificationField } from "./medication-classification-field";
import {
  isMedicationIcon,
  MEDICATION_COLORS,
} from "../lib/medication-appearance";
import {
  getMedicationCategories,
  MEDICATION_CATEGORY_VALUES,
  type MedicationCategory,
  medicationCategoryFlags,
} from "../lib/medication-categories";
import {
  getMedicationType,
  isMeteredMedicationType,
  MEDICATION_TYPES,
} from "../lib/medication-types";
import { toast } from "@/features/notifications/journal-toast";
import {
  medicationNotificationSnapshot,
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
import { formatDose, type Medication } from "@/lib/domain";

import { DEFAULT_INTAKE_DECIMALS, MAX_INTAKE_DECIMALS, fitsIntakePrecision, isIntakePrecision } from "../lib/intake-precision";

const forms = MEDICATION_TYPES;

const inputClass = "h-11 rounded-xl px-3 text-base md:text-sm";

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
  decimalPrecision?: number;
  reminderTime?: string;
  form: Medication["form"];
  color: Medication["color"];
  icon: string;
  iconRotation: number;
  searchQuery: string;
  symbolSource?: SymbolSourceFilter;
  previewMotion?: boolean;
};

function medicationDefaults(medication?: Medication, linkedIngredient = ""): MedicationDraft {
  return {
    name: medication?.name ?? "",
    activeIngredient: medication?.activeIngredient || linkedIngredient,
    categories: getMedicationCategories(medication),
    strength: medication ? String(medication.strengthMg) : "",
    defaultQuantity: String(medication?.defaultQuantity ?? 1),
    decimalPrecision: medication ? medication.decimalPrecision : DEFAULT_INTAKE_DECIMALS,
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
    (draft.decimalPrecision === undefined || isIntakePrecision(draft.decimalPrecision)) &&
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

export type MedicationFormControls = {
  draftKey: string;
  resetDraft: () => boolean;
};

export type MedicationDraftAvailability = {
  name?: string;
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
  const { data, mutate, busy } = useJournalState();
  const { store } = useJournalWorkspace();
  const saving = useRef(false);
  const id = useId();
  const draftKey = medication ? `med:edit:${medication.id}` : "med:new";
  const defaults = () => medicationDefaults(medication,
    medication && data?.activeSubstances?.filter(s => s.medicationIds.includes(medication.id)).map(s => s.name).join(" / "));
  const draft = usePersistentDraft(
    draftKey,
    defaults,
    isMedicationDraft,
  );
  const {
    name,
    activeIngredient,
    categories,
    strength,
    defaultQuantity,
    decimalPrecision = medication?.decimalPrecision,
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
    draft.resetDraft(defaults());
    setError(null);
    setResetRevision((revision) => revision + 1);
    return true;
  };
  // Header controls use this form's live draft; they never create a second store.
  useImperativeHandle(controlsRef, () => ({ draftKey, resetDraft: reset }));
  useEffect(() => {
    onDraftAvailabilityChange?.({ draftKey, hasDraft: draft.hasDraft, name });
    return () => onDraftAvailabilityChange?.({ draftKey, hasDraft: false });
  }, [draftKey, draft.hasDraft, name, onDraftAvailabilityChange]);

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
    if (decimalPrecision !== undefined && !fitsIntakePrecision(quantity, decimalPrecision)) {
      setError(fieldIssue("The default amount needs more decimal places. Increase intake decimal places or change the default amount.",
        '[name="decimalPrecision"]', "Edit decimal places"));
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
          decimalPrecision,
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
              list={`${id}-substance-names`}
              name="activeIngredient"
              value={activeIngredient}
              onChange={(event) => setActiveIngredient(event.target.value)}
              placeholder="e.g. Diazepam"
              maxLength={160}
              autoComplete="off"
              spellCheck={false}
              className={inputClass}
            />
            <datalist id={`${id}-substance-names`}>
              {data?.activeSubstances?.map(s => <option key={s.id} value={s.name} />)}
            </datalist>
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
          <Label htmlFor={`${id}-precision`}>Intake decimal places</Label>
          <select id={`${id}-precision`} name="decimalPrecision" className={`${inputClass} w-full border border-input bg-background`}
            aria-describedby={`${id}-precision-help`} value={decimalPrecision ?? DEFAULT_INTAKE_DECIMALS}
            onChange={(event) => setField("decimalPrecision", Number(event.target.value))}>
            {Array.from({ length: MAX_INTAKE_DECIMALS + 1 }, (_, places) => (
              <option key={places} value={places}>{places === 0 ? "0 · Whole units" : places}</option>
            ))}
          </select>
          <p id={`${id}-precision-help`} className="text-[10px] leading-relaxed text-muted-foreground">
            Sets the smallest fraction you can log. Existing intakes keep their recorded amounts.
          </p>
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
