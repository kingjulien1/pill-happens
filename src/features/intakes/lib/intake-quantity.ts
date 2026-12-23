import { DEFAULT_INTAKE_DECIMALS, fitsIntakePrecision } from "@/features/medications/lib/intake-precision";
import { intakeHistoryIndex } from "./intake-history-index";

export const MIN_INTAKE_QUANTITY = 0.000001;
export const MAX_INTAKE_QUANTITY = 10_000;
/** Editor precision is independent of a medication's quantity-step setting. */
export const INTAKE_QUANTITY_DECIMAL_PLACES = DEFAULT_INTAKE_DECIMALS;
export const MIN_EDITABLE_INTAKE_QUANTITY = 0.01;

type Decimal = { coefficient: bigint; scale: number };

const decimal = (raw: string): Decimal | null => {
  // Match the saved draft limit and reject grouping, exponents and partial marks.
  if (typeof raw !== "string" || raw.length > 256) return null;
  const text = raw.trim();
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text)) return null;
  const [whole = "0", fraction = ""] = text.replace(",", ".").split(".");
  return {
    coefficient: BigInt(`${whole || "0"}${fraction}`),
    scale: fraction.length,
  };
};

/** Parse a decimal control without rewriting the user's unfinished draft. */
export function parseIntakeQuantity(raw: string): number | null {
  if (!decimal(raw)) return null;
  const value = Number(raw.trim().replace(",", "."));
  return Number.isFinite(value) ? value : null;
}

const numericDecimal = (value: number): Decimal => {
  const [mantissa, exponent = "0"] = String(Math.abs(value)).split("e");
  const [whole, fraction = ""] = mantissa.split(".");
  const shift = Number(exponent) - fraction.length;
  return {
    coefficient:
      BigInt(`${whole}${fraction}`) * 10n ** BigInt(Math.max(0, shift)),
    scale: Math.max(0, -shift),
  };
};

/** Step exactly from the entered fraction; increments never restrict typed values. */
export function stepIntakeQuantity(raw: string, delta: number): string | null {
  const current = decimal(raw);
  if (!current || !Number.isFinite(delta)) return null;
  const change = numericDecimal(delta);
  const minimumDecimal = numericDecimal(MIN_INTAKE_QUANTITY);
  const maximumDecimal = numericDecimal(MAX_INTAKE_QUANTITY);
  const scale = Math.max(
    current.scale,
    change.scale,
    minimumDecimal.scale,
    maximumDecimal.scale,
  );
  const atScale = ({ coefficient, scale: from }: Decimal) =>
    coefficient * 10n ** BigInt(scale - from);
  const stepped = atScale(current) + (delta < 0 ? -1n : 1n) * atScale(change);
  const minimum = atScale(minimumDecimal);
  const maximum = atScale(maximumDecimal);
  const bounded =
    stepped < minimum ? minimum : stepped > maximum ? maximum : stepped;
  const digits = String(bounded).padStart(scale + 1, "0");
  const whole = digits.slice(0, -scale);
  const fraction = digits.slice(-scale).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

/**
 * Accept decimal editing, including unfinished marks, without interpreting an
 * exponent, unit label or grouping separator as a different quantity. Extra
 * fractional keystrokes/pasted digits are limited, never carried into a dose.
 */
export function limitIntakeQuantityInput(raw: string, places = DEFAULT_INTAKE_DECIMALS): string | null {
  if (typeof raw !== "string" || raw.length > 256) return null;
  const text = raw.trim();
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d*)?$/.test(text)) return null;
  const mark = text.search(/[.,]/);
  return mark === -1
    ? text
    : text.slice(0, mark + 1 + places);
}

/** Non-negative decimal rounding uses integer arithmetic, including half ties. */
const atEditorScale = ({ coefficient, scale }: Decimal, places: number): bigint => {
  const shift = scale - places;
  if (shift <= 0) return coefficient * 10n ** BigInt(-shift);
  const divisor = 10n ** BigInt(shift);
  return (coefficient + divisor / 2n) / divisor;
};

const formatEditorScale = (coefficient: bigint, places: number, comma = false): string => {
  const editorScale = 10n ** BigInt(places);
  const whole = coefficient / editorScale;
  const fraction = String(coefficient % editorScale)
    .padStart(places, "0")
    .replace(/0+$/, "");
  return fraction ? `${whole}${comma ? "," : "."}${fraction}` : String(whole);
};

/**
 * Display existing/default values at the selected precision. Already
 * editable strings keep their decimal mark, zeros and unfinished state. This
 * does not mutate a draft or record, clamp a tiny value upwards, or make a
 * rounded zero valid for saving.
 */
export function normalizeIntakeQuantityForEditor(raw: string, places = DEFAULT_INTAKE_DECIMALS): string | null {
  const limited = limitIntakeQuantityInput(raw, places);
  if (limited === null) return null;
  const current = decimal(raw);
  if (!current || current.scale <= places)
    return limited;
  return formatEditorScale(atEditorScale(current, places), places, raw.includes(","));
}

/** Distinguish real precision loss from harmless zeros or decimal-mark changes. */
export function hasIntakeQuantityEditorPrecisionLoss(raw: string, places = DEFAULT_INTAKE_DECIMALS): boolean {
  const current = decimal(raw);
  const normalized = normalizeIntakeQuantityForEditor(raw, places);
  const visible = normalized === null ? null : decimal(normalized);
  if (!current || !visible) return false;
  const scale = Math.max(current.scale, visible.scale);
  return (
    current.coefficient * 10n ** BigInt(scale - current.scale) !==
    visible.coefficient * 10n ** BigInt(scale - visible.scale)
  );
}

/** Use the same amount in an editor and in a preview of its saved draft. */
export function resolveIntakeQuantity(
  raw: string,
  original?: number,
  reminder?: number,
  precision?: number,
) {
  const places = precision ?? DEFAULT_INTAKE_DECIMALS;
  const minimum = 1 / 10 ** places;
  const unchanged =
    original !== undefined &&
    (raw === String(original) || parseIntakeQuantity(raw) === original);
  const exactReminder = reminder !== undefined && raw === String(reminder);
  const normalized = normalizeIntakeQuantityForEditor(raw, places);
  // A restored draft may predate a precision change. Keep the entered digits
  // visible and require correction before saving a different dose.
  const needsCorrection = precision !== undefined && !unchanged && hasIntakeQuantityEditorPrecisionLoss(raw, places);
  const editorQuantity = needsCorrection || exactReminder
    ? raw
    : (normalized ??
      (unchanged && original < minimum ? "0" : ""));
  const visibleQuantity = parseIntakeQuantity(editorQuantity);
  const originalQuantityPreserved =
    unchanged &&
    (normalized === null || hasIntakeQuantityEditorPrecisionLoss(raw, places));
  const effectiveQuantity = originalQuantityPreserved
    ? original
    : visibleQuantity;
  const validQuantity =
    effectiveQuantity !== null &&
    !needsCorrection &&
    effectiveQuantity > 0 &&
    (originalQuantityPreserved ||
      exactReminder ||
      effectiveQuantity >= minimum) &&
    effectiveQuantity <= MAX_INTAKE_QUANTITY;
  return {
    editorQuantity,
    visibleQuantity,
    effectiveQuantity,
    validQuantity,
    originalQuantityPreserved,
  };
}

/**
 * Keep the general legacy stepper above lossless. Only this editor variant
 * rounds its result to the selected precision and uses the editor's representable bounds.
 */
export function stepEditableIntakeQuantity(
  raw: string,
  delta: number,
  places = DEFAULT_INTAKE_DECIMALS,
): string | null {
  const visible = normalizeIntakeQuantityForEditor(raw, places);
  const next = visible === null ? null : stepIntakeQuantity(visible, delta);
  if (next === null) return null;
  const stepped = decimal(next);
  if (!stepped) return null;
  const rounded = atEditorScale(stepped, places);
  const minimum = 1n;
  const maximum = atEditorScale(numericDecimal(MAX_INTAKE_QUANTITY), places);
  const bounded =
    rounded < minimum ? minimum : rounded > maximum ? maximum : rounded;
  return formatEditorScale(bounded, places);
}

/** Shortcut quantities use the editor's fixed decimal precision. */
export function formatQuantityShortcut(quantity: number): string {
  if (Number.isInteger(quantity)) return String(quantity);
  const scale = 10 ** INTAKE_QUANTITY_DECIMAL_PLACES;
  const scaled = Math.round(quantity * scale);
  if (quantity < 0 || scaled / scale !== quantity) return String(quantity);

  const remainder = scaled % scale;
  let divisor = scale;
  let next = remainder;
  while (next) [divisor, next] = [next, divisor % next];
  const fraction = `${remainder / divisor}/${scale / divisor}`;
  const whole = Math.floor(scaled / scale);
  return whole ? `${whole} ${fraction}` : fraction;
}

/** Rank exact, editable quantities by use, then by most recent intake. */
const quantityRanks = new WeakMap<object, Map<number, number[]>>();
const editableShortcut = (n: number, places: number) =>
  Number.isFinite(n) &&
  n >= 1 / 10 ** places &&
  n <= MAX_INTAKE_QUANTITY &&
  fitsIntakePrecision(n, places);

export function rankedIntakeQuantities(
  medicationId: string,
  entries: readonly {
    medicationId: string;
    quantity: number;
    takenAt: string;
  }[],
  places = DEFAULT_INTAKE_DECIMALS,
): readonly number[] {
  const usage = intakeHistoryIndex(entries).quantities.get(medicationId);
  if (!usage) return [];
  const ranks = quantityRanks.get(usage) ?? new Map<number, number[]>();
  const cached = ranks.get(places);
  if (cached) return cached;
  const ranked = [...usage]
    .filter(([n]) => editableShortcut(n, places))
    .sort(([a, x], [b, y]) => y.count - x.count || y.latest - x.latest || a - b)
    .map(([n]) => n);
  ranks.set(places, ranked);
  quantityRanks.set(usage, ranks);
  return ranked;
}

export function intakeQuantityShortcuts(
  medicationId: string,
  entries: readonly {
    medicationId: string;
    quantity: number;
    takenAt: string;
  }[],
  defaultQuantity: number | undefined,
  fallback: readonly number[],
  cachedRank?: readonly number[],
  places = DEFAULT_INTAKE_DECIMALS,
) {
  const ranked = cachedRank ?? rankedIntakeQuantities(medicationId, entries, places);
  const choices = new Set(
    [...ranked, defaultQuantity ?? 1, ...fallback].filter(n => editableShortcut(n, places)),
  );
  return [...choices].slice(0, 5).sort((a, b) => a - b);
}
