"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { ActionIcon } from "@/components/icons/action-icon";
import { toast } from "@/features/notifications/journal-toast";
import { goalNotificationSnapshot } from "@/features/notifications/lib/notification-change-preview";
import { useJournal } from "@/providers/journal-provider";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { GoalDashboard } from "./goal-dashboard";
import { goalHref, goalLimit, goalUnit, unitLabel } from "./lib/goal-target";
import { Button } from "@/components/ui/button";
import { dayKey, formatDose, isValidDayKey } from "@/lib/domain";

const GoalForm = dynamic(() =>
  import("./goal-form").then((module) => module.GoalForm),
);

export function GoalsPage() {
  const router = useRouter();
  const day = useSearchParams().get("day");
  const { data, now, mutate, busy } = useJournal();
  const { dialog, openDialog, closeDialog } = useJournalWorkspace();
  const goalDialog =
    dialog?.kind === "goal-new" || dialog?.kind === "goal-edit" ? dialog : null;
  const editingGoal =
    goalDialog?.kind === "goal-edit"
      ? data?.goals.find((g) => g.id === goalDialog.id)
      : undefined;
  const open = goalDialog?.kind === "goal-new" || !!editingGoal;
  const formKey = editingGoal
    ? "goal:edit:" + editingGoal.id
    : goalDialog?.id
      ? "goal:checkpoint:" + goalDialog.id
      : "goal:new";
  const [deleting, setDeleting] = useState<string | null>(null);
  useEffect(() => {
    if (data && goalDialog?.kind === "goal-edit" && !editingGoal)
      closeDialog(goalDialog);
  }, [data, goalDialog, editingGoal, closeDialog]);
  if (!data || !now) return null;
  const today = dayKey(now, data.settings.timezone);
  const goals = data.goals;
  async function remove() {
    if (!deleting) return;
    try {
      const removed = goals.find((goal) => goal.id === deleting);
      const beforePreview = removed
        ? goalNotificationSnapshot(
            removed,
            data?.medications.find((item) => item.id === removed.medicationId),
          )
        : undefined;
      const saved = await mutate(`goals/${deleting}`, undefined, "DELETE");
      setDeleting(null);
      toast.success("Goal removed. Your entries stay saved.", {
        journalScope: saved.notificationScope,
        ...(saved.unchanged ? { variant: "unchanged" as const } : {}),
        heading: "Goal removed",
        details: {
          ...(beforePreview ? { preview: { before: beforePreview } } : {}),
          paragraphs: [
            "This goal has been removed from your saved maximums. Intake records are unchanged; daily goal progress now follows the remaining effective goal, if one applies.",
          ],
          ...(removed
            ? {
                facts: [
                  {
                    label: "Removed Maximum",
                    value: `${formatDose(goalLimit(removed))} ${unitLabel(goalUnit(removed), goalLimit(removed))}`,
                  },
                  { label: "Started", value: removed.startsOn },
                ],
              }
            : {}),
          links: [{ label: "Review Goals", href: "/goals" }],
          footer:
            "Undo restores the removed goal with its original date range.",
        },
        ...(saved.undo
          ? {
              undo: {
                label: "Restore Goal",
                onUndo: saved.undo,
                receipt: saved.receipt,
              },
            }
          : {}),
      });
    } catch {
      /* provider displays error */
    }
  }
  return (
    <>
      <GoalDashboard
        data={data}
        today={today}
        onAdd={(id) =>
          openDialog(id ? { kind: "goal-new", id } : { kind: "goal-new" })
        }
        onRemove={setDeleting}
        onEdit={(id) => openDialog({ kind: "goal-edit", id })}
      />
      <ResponsiveModal
        open={open}
        onOpenChange={(next) => {
          if (!next && goalDialog) closeDialog(goalDialog);
        }}
        scrollKey={formKey}
        title={
          editingGoal
            ? "Edit goal"
            : goalDialog?.id
              ? "Add a checkpoint"
              : "Set a medication goal"
        }
        context="Your reduction goals"
        description={
          editingGoal
            ? "Update the target, dates or note for this saved checkpoint."
            : "Choose the daily maximum you’ve agreed with your prescriber. You can stay here as long as you need or set an end date."
        }
      >
        {open && (
          <GoalForm
            key={formKey}
            draftKey={formKey}
            checkpointId={
              goalDialog?.kind === "goal-new" ? goalDialog.id : undefined
            }
            editingGoal={editingGoal}
            onSaved={(planKey) => {
              closeDialog(dialog ?? undefined);
              const focusDay =
                editingGoal && day && isValidDayKey(day) ? day : undefined;
              router.replace(goalHref(planKey, focusDay), { scroll: false });
            }}
          />
        )}
      </ResponsiveModal>
      <ResponsiveModal
        open={Boolean(deleting)}
        showFooterNavigation={false}
        onOpenChange={(v) => !v && setDeleting(null)}
        scrollKey={deleting ? `goal:remove:${deleting}` : "goal:remove"}
        title="Remove This Goal?"
        context="Confirm Removal"
        description="This also removes it from historical summaries. Your intake entries stay in your journal."
      >
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            className="h-12 rounded-xl"
            onClick={() => setDeleting(null)}
          >
            Keep goal
          </Button>
          <Button
            variant="destructive"
            disabled={busy}
            className="h-12 rounded-xl"
            onClick={() => void remove()}
          >
            <ActionIcon name="delete" />
            Remove goal
          </Button>
        </div>
      </ResponsiveModal>
    </>
  );
}
