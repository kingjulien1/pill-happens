"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { RouteOff } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { ActionIcon } from "@/components/icons/action-icon";
import { toast } from "@/features/notifications/journal-toast";
import { goalNotificationSnapshot } from "@/features/notifications/lib/notification-change-preview";
import { useJournal } from "@/providers/journal-provider";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import themed from "@/components/dialogs/themed-dialog.module.css";
import recap from "./day-goals.module.css";
import { GoalDashboard } from "./goal-dashboard";
import { GoalRecap } from "./goal-recap";
import { receiptGoalReadings } from "./lib/receipt-goal-check-in";
import { intakeRuleLabel } from "@/features/timing-rules/timing-rules";
import { GoalJourney } from "./goal-journey";
import { goalHistory } from "./lib/goal-progress";
import {
  goalHref,
  goalLimit,
  goalPlanKey,
  goalUnit,
  unitLabel,
} from "./lib/goal-target";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import { Button } from "@/components/ui/button";
import { dayKey, formatDay, formatDose, isValidDayKey } from "@/lib/domain";
import styles from "./goals-page.module.css";

const GoalForm = dynamic(() =>
  import("./goal-form").then((module) => module.GoalForm),
);

export function GoalsPage({ planKey }: { planKey?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const day = params.get("day");
  const scope = params.get("checkIn");
  const target = params.get("target");
  const { data, now, mutate, busy } = useJournal();
  const savedGoals = data?.goals;
  const history = useMemo(
    () =>
      planKey && savedGoals
        ? goalHistory(
            savedGoals.filter((goal) => goalPlanKey(goal) === planKey),
          )
        : [],
    [savedGoals, planKey],
  );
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
  const focusDay = day && isValidDayKey(day) && day <= today ? day : null;
  const receiptScope = target && day && isValidDayKey(day) && (scope === "medication" || scope === "category" || scope === "type")
    ? { scope, target } as const : null;
  const receiptRows = day && receiptScope ? receiptGoalReadings(data, day, receiptScope) : [];
  const closeReceipt = () => router.replace("/goals", { scroll: false });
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
      const saved = await mutate(
        `goals/${encodeURIComponent(deleting)}`,
        undefined,
        "DELETE",
      );
      setDeleting(null);
      if (
        planKey &&
        !saved.data.goals.some((goal) => goalPlanKey(goal) === planKey)
      )
        router.replace("/goals");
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
      {planKey ? (
        <div
          className={styles.page}
          style={journalDashboardPaint(data.medications)}
        >
          {history.length ? (
            <GoalJourney
              key={planKey + ":" + focusDay}
              data={data}
              planKey={planKey}
              today={today}
              focusDay={focusDay}
              history={history}
              actions={{
                onAdd: (id) =>
                  openDialog(
                    id ? { kind: "goal-new", id } : { kind: "goal-new" },
                  ),
                onEdit: (id) => openDialog({ kind: "goal-edit", id }),
                onRemove: setDeleting,
              }}
            />
          ) : (
            <section className={styles.empty}>
              <span className={styles.emptyIcon}>
                <RouteOff aria-hidden="true" />
              </span>
              <h1>Goal not found</h1>
              <p>This goal is no longer in your journal.</p>
            </section>
          )}
        </div>
      ) : (
        <GoalDashboard
          data={data}
          today={today}
          onAdd={() => openDialog({ kind: "goal-new" })}
        />
      )}
      {receiptScope && day && (
        <ResponsiveModal
          open
          onOpenChange={(next) => { if (!next) closeReceipt(); }}
          headerVariant="check-in"
          title="Goal Check-In"
          context={intakeRuleLabel(receiptScope, data.medications)}
          description={formatDay(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          surfaceClassName={`${themed.themed} ${recap.dialog} ${recap.allGoals} ${themed.goalPalette}`}
        >
          {receiptRows.length
            ? <GoalRecap data={data} day={day} rows={receiptRows} directory />
            : <p className={recap.empty}>No daily goal was set for this selection on this day.</p>}
        </ResponsiveModal>
      )}
      <ResponsiveModal
        open={open}
        onOpenChange={(next) => {
          if (!next && goalDialog) closeDialog(goalDialog);
        }}
        showFooterNavigation={false}
        headerVariant="check-in"
        surfaceClassName={`${themed.themed} ${recap.dialog} ${recap.allGoals} ${themed.goalPalette} ${recap.editSurface}`}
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
            onComparisonSaved={()=>{closeDialog(dialog ?? undefined); router.push("/goals#dose-comparisons");}}
            onSaved={(savedKey) => {
              closeDialog(dialog ?? undefined);
              const href = goalHref(
                savedKey,
                editingGoal ? (focusDay ?? undefined) : undefined,
              );
              if (planKey) router.replace(href, { scroll: false });
              else router.push(href);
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
