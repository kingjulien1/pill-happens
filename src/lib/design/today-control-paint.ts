import type { CSSProperties } from "react";
import type { Medication } from "@/lib/domain";
import { colorContrast, mixAppColors, type AppThemeHex } from "@/lib/app-theme";
import { getMedicationColor } from "@/features/medications/lib/medication-appearance";

/** The Log Intake face follows the journal's chosen Ritalin pigment over white. */
export function intakeLaunchFace(medications: readonly Medication[]) {
  const ritalin =
    medications.find((med) => /^ritalin$/i.test(med.name.trim())) ??
    medications.find((med) => /^ritalin\b/i.test(med.name.trim()));
  return mixAppColors(
    getMedicationColor(ritalin?.color ?? "tw-zinc-300").hex,
    "#ffffff",
    0.67,
  );
}

export function intakeLaunchInk(face: AppThemeHex) {
  const darkFace = colorContrast(face, "#000000") < 4.5;
  const heart = darkFace
    ? getMedicationColor("tw-violet-200").hex
    : mixAppColors("#30203e", getMedicationColor("tw-violet-700").hex, 0.6);
  const mauveHeart = mixAppColors(
    heart,
    getMedicationColor("tw-mauve-800").hex,
    2 / 3,
  );
  const primary = darkFace ? "#ffffff" : "#000000";
  // Preserve the mixture wherever possible, including on custom medication faces.
  let secondary = mauveHeart;
  for (
    let step = 1;
    step <= 12 && colorContrast(secondary, face) < 4.5;
    step++
  ) {
    secondary = mixAppColors(primary, mauveHeart, step / 12);
  }
  return { darkFace, secondary };
}

/** Shared saturated rim and contrasting face for the journal dashboards. */
export function journalDashboardPaint(
  medications: readonly Medication[],
): CSSProperties {
  const face = intakeLaunchFace(medications);
  const ink = intakeLaunchInk(face);
  return {
    "--goal-face": face,
    "--goal-ink": ink.darkFace ? "#fff" : "#17121d",
    "--goal-secondary": ink.secondary,
  } as CSSProperties;
}

/** One material family: a prominent satin face and quieter glass tools. */
const tones = {
  light: {
    face: "#582447",
    ink: "#fff7fc",
    secondary: "#f8d7ea",
    highlight: "#dfc1f43d",
    blush: "#f9a8d428",
    rim: "#a95f963d",
    edge: "#f2d2e780",
    shadow: "#6a2e6630",
    well: "#fff4fb14",
    toolFace: "#f8e9f4e8",
    toolOpaque: "#f8e9f4",
    toolInk: "#9d174d",
    toolRim: "#b65a923b",
    toolEdge: "#bc72a461",
  },
  dark: {
    face: "#e8d3f5",
    ink: "#35233f",
    secondary: "#62436d",
    highlight: "#fff5fce6",
    blush: "#f5b8dfb3",
    rim: "#cbb0ed38",
    edge: "#fff6ffbf",
    shadow: "#110b2352",
    well: "#50305d14",
    toolFace: "#392d49ad",
    toolOpaque: "#392d49",
    toolInk: "#e8d2f7",
    toolRim: "#cbb0ed38",
    toolEdge: "#f2ddff47",
  },
} as const;

const token = (name: string) =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const names = Object.keys(tones.light) as (keyof typeof tones.light)[];

/** Explicit light/dark pigments are available to CSS before hydration. */
export const TODAY_CONTROL_PAINT = Object.fromEntries(
  (["light", "dark"] as const).flatMap((mode) =>
    names.map((name) => [
      `--control-${token(name)}-${mode}`,
      tones[mode][name],
    ]),
  ),
) as CSSProperties & Record<`--control-${string}`, string>;

export const controlModeDeclarations = (mode: "light" | "dark") =>
  names
    .map(
      (name) =>
        `--control-${token(name)}: var(--control-${token(name)}-${mode});`,
    )
    .join("\n");
