"use client";

import { BrandingOutlined } from "@/components/icons/branding-outlined";
import Grainient from "@/components/layout/grainient";
import { SecondaryIntakeButton } from "./secondary-intake-button";
import styles from "./intake-save-button.module.css";

const lagoon = {
  colors: ["#ec4899", "#a855f7", "#6366f1", "#300a71"],
  angle: 288,
  flow: 1.85,
  grainSize: 0.7,
  speed: 3,
  variation: 20,
  contrast: 0.5,
  silk: 1,
  scale: 2.35,
  grainAmount: 0.3,
  interactive: false,
  clickSwirl: false,
};

export function IntakeSaveButton({
  action,
  pending,
  disabled,
  describedBy,
}: {
  action: "create" | "edit";
  pending: boolean;
  disabled: boolean;
  describedBy: string;
}) {
  const edit = action === "edit";
  return (
    <SecondaryIntakeButton
      type="submit"
      data-intake-submit
      className={styles.save}
      disabled={disabled}
      pending={pending}
      aria-describedby={describedBy}
      detail={edit ? "Update!" : "Log it!"}
      backdrop={
        <span className={styles.backdrop} aria-hidden="true">
          <Grainient {...lagoon} />
        </span>
      }
      leadingIcon={<BrandingOutlined size={25.38} strokeWidth={10.13} />}
    >
      {pending ? "Saving…" : edit ? "Save Edits" : "Save Intake"}
    </SecondaryIntakeButton>
  );
}
