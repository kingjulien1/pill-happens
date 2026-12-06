import assert from "node:assert/strict";
import test from "node:test";
import { colorContrast, mixAppColors } from "@/lib/app-theme";
import { getMedicationColor, MEDICATION_COLORS } from "@/features/medications/lib/medication-appearance";
import { intakeLaunchInk } from "./today-control-paint";

test("the launcher's secondary text keeps its mauve heart ink readable on each medication face", () => {
  const heart = mixAppColors(
    "#30203e",
    getMedicationColor("tw-violet-700").hex,
    0.6,
  );
  const mauve = getMedicationColor("tw-mauve-800").hex;
  for (const { hex, label } of MEDICATION_COLORS) {
    const face = mixAppColors(hex, "#ffffff", 0.67);
    const { secondary, darkFace } = intakeLaunchInk(face);
    const expected = mixAppColors(
      darkFace ? getMedicationColor("tw-violet-200").hex : heart,
      mauve,
      2 / 3,
    );
    if (colorContrast(face, expected) >= 4.5)
      assert.equal(secondary, expected, label);
    assert.ok(colorContrast(face, secondary) >= 4.5, label);
  }
});
