/** The smallest supported intake amount is one millionth of a unit. */
export const MAX_INTAKE_DECIMALS = 6;
export const DEFAULT_INTAKE_DECIMALS = 2;

export function isIntakePrecision(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_INTAKE_DECIMALS;
}

/** Older medications use the original two-place editor. */
export function intakePrecision(value?: number) {
  return isIntakePrecision(value) ? value : DEFAULT_INTAKE_DECIMALS;
}

export function fitsIntakePrecision(quantity: number, precision: number) {
  return Number.isFinite(quantity) && Number(quantity.toFixed(intakePrecision(precision))) === quantity;
}
