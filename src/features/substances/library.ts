import { TAILWIND_MEDICATION_COLORS } from "@/features/medications/lib/medication-palette";

export const reviewLevels = [
  "Information",
  "Precaution",
  "Warning",
  "Serious warning",
  "Contraindication",
] as const;
export type Substance = {
  id: string;
  name: string;
  aliases: string[];
  subcategory: string;
  decimalPrecision: number | null;
  description: string;
  medicationIds: string[];
  baseUnit: string;
  severity: (typeof reviewLevels)[number] | null;
  notes: string;
  color: string;
  source: string;
  revision: number;
};

export const nameKey = (name: string) =>
  name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();

function buildBlends() {
  const tones = TAILWIND_MEDICATION_COLORS.filter((t) =>
    /-(300|400|500|600|700)$/.test(t.value),
  );
  const colors = new Map<string, { label: string; hex: string }>();
  const pairs = new Set<string>();
  // Generate each physical color once, including blends whose rounded RGB values coincide.
  for (const [i, a] of tones.entries()) {
    for (const b of tones.slice(i + 1)) {
      if (Math.abs(Number(a.value.slice(-3)) - Number(b.value.slice(-3))) > 200)
        continue;
      const hex =
        "#" +
        [1, 3, 5]
          .map((start) => {
            const component = (hex: string) =>
              parseInt(hex.slice(start, start + 2), 16);
            return Math.round((component(a.hex) + component(b.hex)) / 2)
              .toString(16)
              .padStart(2, "0");
          })
          .join("");
      if (pairs.has(hex)) continue;
      pairs.add(hex);
      colors.set(a.value + "/" + b.value, {
        label: a.label + " + " + b.label,
        hex,
      });
    }
  }
  return { colors, keys: [...colors.keys()] };
}
// Ordinary journal reads skip palette construction until a color is needed.
let blends: ReturnType<typeof buildBlends> | undefined;
const palette = () => (blends ??= buildBlends());
export const substanceColors = () => palette().colors;
export function unusedColor(used: Set<string>) {
  const colorKeys = palette().keys;
  const start = Math.floor(Math.random() * colorKeys.length);
  for (let i = 0; i < colorKeys.length; i++) {
    const color = colorKeys[(start + i) % colorKeys.length];
    if (!used.has(color)) return color;
  }
  throw new Error("All available substance colors are in use.");
}
