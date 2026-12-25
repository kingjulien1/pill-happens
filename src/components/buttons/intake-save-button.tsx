"use client";

import { IntakeActionButton } from "./experimental-button";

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
    <IntakeActionButton
      type="submit"
      data-intake-submit
      data-dialog-primary-button
      aria-busy={pending}
      aria-describedby={describedBy}
      disabled={disabled || pending}
      detail={pending ? undefined : disabled ? "Locked" : edit ? "Update!" : "Log it!"}
    >
      {pending ? "Saving…" : edit ? "Save Edits" : "Save Intake"}
    </IntakeActionButton>
  );
}
