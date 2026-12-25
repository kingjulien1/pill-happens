"use client";

import { IntakeActionButton } from "./experimental-button";

export function IntakeSaveButton({
  action,
  pending,
  locked,
  describedBy,
}: {
  action: "create" | "edit";
  pending: boolean;
  locked: boolean;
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
      disabled={locked || pending}
      showLockBadge={locked && !pending}
      detail={pending ? undefined : locked ? "Locked" : edit ? "Update!" : "Log it!"}
    >
      {pending ? "Saving…" : edit ? "Save Edits" : "Save Intake"}
    </IntakeActionButton>
  );
}
