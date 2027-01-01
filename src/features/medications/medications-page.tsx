"use client";
import { MedicationStockSection, StockLibrary } from "@/features/stock/stock-panel";

import {
  claimMedicationHistoryNotice,
  medicationHistoryNoticeId,
} from "./lib/medication-history-notice";
import { getMedicationType } from "./lib/medication-types";
import { sortMedicationsByUsage } from "./lib/medication-usage";
import {
  normalizeJournalMentionText,
  parseJournalMentionHref,
} from "@/features/journal/lib/journal-mentions";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import dashboardStyles from "@/features/goals/goals-page.module.css";
import mentionStyles from "./medication-mention-filter.module.css";
import { LibraryCreateAction } from "@/components/buttons/library-create-action";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { FlaskConical, Pill, X } from "lucide-react";
import { toast } from "@/features/notifications/journal-toast";
import { medicationNotificationSnapshot } from "@/features/notifications/lib/notification-change-preview";
import { useJournal, useDailyDerived } from "@/providers/journal-provider";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { MedicationIndex } from "./index/medication-index";
import { ActivityReader } from "./index/activity-reader";
import { medicationWeek } from "./index/index-readings";
import { intakeHistoryIndex } from "@/features/intakes/lib/intake-history-index";
import { MedicationDialogActions } from "./form/medication-dialog-actions";
import {
  MedicationListHeading,
  type RotationFilter,
} from "./medications-heading";
import type {
  MedicationDraftAvailability,
  MedicationFormControls,
} from "./form/medication-form";
import { Button } from "@/components/ui/button";
import { dayKey, type Medication } from "@/lib/domain";
import { EmptyState } from "@/components/layout/collection-empty-state";

const MedicationForm = dynamic(() =>
  import("./form/medication-form").then((module) => module.MedicationForm),
);

export function MedicationsPage() {
  const { data, mutate, busy, notificationScope, now } = useJournal();
  const derived = useDailyDerived();
  const search = useSearchParams();
  const [rotationFilter, setRotationFilter] = useState<RotationFilter>("rotation");
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const readerHeading = useRef<HTMLHeadingElement>(null);
  const inspectOpener = useRef<HTMLButtonElement>(null);
  const referenceQuery = new URLSearchParams();
  const clearQuery = new URLSearchParams(search.toString());
  for (const key of ["medication", "ingredient", "type"]) {
    for (const value of search.getAll(key)) referenceQuery.append(key, value);
    clearQuery.delete(key);
  }
  const hasReference = referenceQuery.size > 0;
  const referenceKey = referenceQuery.toString();
  const reference = hasReference ? parseJournalMentionHref(`/medications?${referenceKey}`) : null;
  const clearReferenceHref = `/medications${clearQuery.size ? `?${clearQuery}` : ""}`;
  const referenceVisit = useRef("");
  const noticeDay = data && now ? dayKey(now, data.settings.timezone) : null;
  const {
    dialog,
    openDialog,
    closeDialog,
    ready: workspaceReady,
  } = useJournalWorkspace();
  const medicationDialog =
    dialog?.kind === "medication-new" || dialog?.kind === "medication-edit"
      ? dialog
      : null;
  const editing =
    medicationDialog?.kind === "medication-edit"
      ? data?.medications.find((item) => item.id === medicationDialog.id)
      : undefined;
  const open = Boolean(
    medicationDialog && (medicationDialog.kind === "medication-new" || editing),
  );
  const formControls = useRef<MedicationFormControls>(null);
  const medicationOpener = useRef<HTMLElement | null>(null);
  const [formDraft, setFormDraft] =
    useState<MedicationDraftAvailability | null>(null);
  const formDraftKey = editing ? `med:edit:${editing.id}` : "med:new";
  const canResetDraft =
    formDraft?.draftKey === formDraftKey && formDraft.hasDraft;
  useLayoutEffect(() => {
    if (!referenceKey) {
      referenceVisit.current = "";
      return;
    }
    if (!workspaceReady || referenceVisit.current === referenceKey) return;
    referenceVisit.current = referenceKey;
    // Direct links arrive at the referenced list, never an unrelated restored editor.
    if (medicationDialog) closeDialog(medicationDialog);
  }, [referenceKey, workspaceReady, medicationDialog, closeDialog]);
  useEffect(() => {
    if (data && medicationDialog?.kind === "medication-edit" && !editing)
      closeDialog(medicationDialog);
  }, [data, medicationDialog, editing, closeDialog]);
  useEffect(() => {
    if (!data || !noticeDay) return;
    let active = true;
    const show = () => {
      if (!active || document.hidden) return;
      const day = dayKey(new Date(), data.settings.timezone);
      if (!claimMedicationHistoryNotice(notificationScope, day, () => localStorage))
        return;
      const linkedMedications = new Set(
        data.intakes.map((entry) => entry.medicationId),
      ).size;
      toast.info(
        "Strength edits recalculate doses · Logged details stay as entered",
        {
          id: medicationHistoryNoticeId,
          persistence: false,
          journalScope: notificationScope,
          heading: "Medication edits update history.",
          duration: 18_000,
          details: {
            paragraphs: [
              "Medication edits stay in sync across your journal, including entries you recorded before the change.",
            ],
            facts: [
              { label: "Entries", value: String(data.intakes.length) },
              { label: "Library", value: String(data.medications.length) },
              {
                label: "Dose totals",
                value: `${linkedMedications} logged medication${linkedMedications === 1 ? "" : "s"}`,
              },
            ],
            links: [{ label: "Medication Library", href: "/medications" }],
            footer:
              "Names, strengths and appearance stay consistent wherever that medication appears.",
          },
        },
      );
    };
    const check = () => {
      if (document.hidden) return;
      if (navigator.locks)
        void navigator.locks
          .request(medicationHistoryNoticeId + ":" + notificationScope, show)
          .catch(show);
      else show();
    };
    check();
    document.addEventListener("visibilitychange", check);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", check);
    };
  }, [data, noticeDay, notificationScope]);
  const week = useMemo(() => data && noticeDay ? medicationWeek(data, noticeDay) : [], [data, noticeDay]);
  if (!data) return null;
  const counts = intakeHistoryIndex(data.intakes).counts;
  const activeCount = data.medications.filter(item => !item.archived).length;
  const medications = sortMedicationsByUsage(
    data.medications.filter((item) =>
      hasReference
        ? reference?.kind === "medication"
          ? item.id === reference.id
          : reference?.kind === "type" ? item.form === reference.form
          : reference?.kind === "ingredient"
            ? normalizeJournalMentionText(item.activeIngredient ?? "") ===
              normalizeJournalMentionText(reference.ingredient)
            : false
        : true,
    ),
    data.intakes,
    derived?.medicationUsage,
  );
  const visibleMedications = hasReference ? medications : medications.filter(
    (item) => item.archived === (rotationFilter === "bench"),
  );
  const referenceAvailable = medications.length > 0;
  const ReferenceIcon = reference?.kind === "ingredient" ? FlaskConical : Pill;
  const referenceTitle =
    reference?.kind === "type" ? getMedicationType(reference.form).label : reference?.kind === "ingredient"
      ? medications[0]?.activeIngredient?.trim() || reference.ingredient
      : reference?.kind === "medication"
        ? medications[0]?.name || "Medication unavailable"
        : "Reference unavailable";
  async function changeRotation(medication: Medication): Promise<boolean> {
    if (busy) return false;
    const beforePreview = {
      kind: "medication" as const,
      medication: medicationNotificationSnapshot(medication),
    };
    try {
      const saved = await mutate(
        `medications/${medication.id}`,
        { archived: !medication.archived },
        "PATCH",
      );
      const updatedMedication = saved.data.medications.find(
        (item) => item.id === medication.id,
      );
      toast.success(
        medication.archived
          ? `${medication.name} is back in rotation.`
          : `${medication.name} is on the bench.`,
        {
          journalScope: saved.notificationScope,
          ...(saved.unchanged ? { variant: "unchanged" as const } : {}),
          heading: medication.archived
            ? "Back in rotation."
            : "Medication benched.",
          details: {
            ...(updatedMedication
              ? {
                  preview: {
                    before: beforePreview,
                    after: {
                      kind: "medication" as const,
                      medication:
                        medicationNotificationSnapshot(updatedMedication),
                    },
                  },
                }
              : {}),
            paragraphs: [
              medication.archived
                ? "This medication is available for new intakes with its saved defaults."
                : "This medication is on the bench. Past intakes and totals stay in your journal.",
            ],
            facts: [
              { label: "Medication", value: medication.name },
              {
                label: "Rotation",
                value: medication.archived ? "In rotation" : "Benched",
              },
            ],
            links: [{ label: "Medication Library", href: "/medications" }],
            footer: "Undo returns this medication to its previous status.",
          },
          ...(saved.undo
            ? {
                undo: {
                  label: "Undo Status Change",
                  onUndo: saved.undo,
                  receipt: saved.receipt,
                },
              }
            : {}),
        },
      );
      if (
        medicationDialog?.kind === "medication-edit" &&
        medicationDialog.id === medication.id
      ) {
        closeDialog(medicationDialog);
      } else if (!hasReference) {
        document
          .querySelector<HTMLButtonElement>(
            `[data-rotation-filter="${rotationFilter}"]`,
          )
          ?.focus();
      }
      return true;
    } catch {
      /* Provider displays the error; keep the editor and draft available. */
      return false;
    }
  }
  return (
    <div
      data-medications-page
      className={dashboardStyles.theme}
      style={journalDashboardPaint(data.medications)}
    >
      {!hasReference && week.length > 0 && <ActivityReader week={week} headingRef={readerHeading}
        medication={data.medications.find(item => item.id === inspectedId)}
        onReturn={() => {
          setInspectedId(null);
          const target = inspectOpener.current?.isConnected ? inspectOpener.current : readerHeading.current;
          target?.focus({ preventScroll: true });
          target?.scrollIntoView({ block: "center" });
        }} />}
      <MedicationListHeading logged={data.intakes.length} activeCount={activeCount}
        archivedCount={data.medications.length - activeCount} filter={rotationFilter}
        onFilter={hasReference ? undefined : next => {setRotationFilter(next);setInspectedId(null);}} />
      {hasReference ? (
        <section
          className={mentionStyles.filter}
          aria-label="Journal reference"
          data-medication-mention-filter
          data-reference-kind={reference?.kind ?? "invalid"}
          data-reference-state={referenceAvailable ? "matched" : "unavailable"}
        >
          <span className={mentionStyles.icon} aria-hidden="true">
            <ReferenceIcon size={18} strokeWidth={2.1} />
          </span>
          <div className={mentionStyles.copy}>
            <p className={mentionStyles.eyebrow}>
              {reference?.kind === "ingredient"
                ? "Active ingredient"
                : reference?.kind === "type" ? "Medication type" : "Linked medication"}
            </p>
            <h2 className={mentionStyles.title} title={referenceTitle}>
              {referenceTitle}
            </h2>
            <p className={mentionStyles.detail} role="status">
              {referenceAvailable
                ? `${medications.length} ${medications.length === 1 ? "medication" : "medications"}${medications.some((item) => item.archived) ? " · Includes benched medication" : " · In your kit"}`
                : reference?.kind === "ingredient"
                  ? "No medication currently uses this ingredient. Your journal link stays intact."
                  : "This reference no longer matches your kit. Your journal link stays intact."}
            </p>
          </div>
          <Button
            navigation
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href={clearReferenceHref} scroll={false} />}
            className={`${mentionStyles.clear} h-auto p-0`}
            aria-label="Clear journal reference and show medication kit"
            data-medication-mention-clear
          >
            <X size={13} strokeWidth={2.2} aria-hidden="true" />
            Show kit
          </Button>
        </section>
      ) : null}
      <div id="medication-library-list">
        {!medications.length ? (
          hasReference ? (
            <p className={mentionStyles.empty} data-medication-mention-empty>
              Choose Show kit to return to your saved medication list.
            </p>
          ) : (
            <EmptyState icon="medications" title="Start with Your Medication.">
              Add the exact name and strength from the packaging. Your first log
              starts here.
            </EmptyState>
          )
        ) : !visibleMedications.length ? (
          <p className={mentionStyles.empty} role="status">
            {rotationFilter === "bench"
              ? "The bench is empty. All your medications are in rotation."
              : "Your medications are on the bench. Choose one to return it to rotation."}
          </p>
        ) : (
          <MedicationIndex key={hasReference ? referenceKey : rotationFilter}
            controls={!hasReference} medications={visibleMedications} counts={counts} week={week} busy={busy}
            onInspect={hasReference || !week.length ? undefined : (medication, opener) => {
              inspectOpener.current = opener;
              setInspectedId(medication.id);
              requestAnimationFrame(() => {
                readerHeading.current?.focus({ preventScroll: true });
                readerHeading.current?.closest("section")?.scrollIntoView({ block: "start" });
              });
            }}
            onEdit={(medication, opener) => {
              medicationOpener.current = opener;
              openDialog({ kind: "medication-edit", id: medication.id });
            }} />
        )}
      </div>
      {now && !hasReference && <StockLibrary data={data} now={now} />}
      <LibraryCreateAction label="Add Medication" note="Your medications, your defaults, your way."
        onClick={(event) => {
          medicationOpener.current = event.currentTarget;
          openDialog({ kind: "medication-new" });
        }} />
      <ResponsiveModal
        open={open}
        onOpenChange={(next) => {
          if (!next && medicationDialog) closeDialog(medicationDialog);
        }}
        scrollKey={editing ? `med:edit:${editing.id}` : "med:new"}
        returnFocus={() => {
          const opener = medicationOpener.current;
          // Status changes can reorder a card; keep a stable keyboard target.
          return opener?.isConnected &&
            !opener.matches(":disabled, [aria-disabled='true']")
            ? opener
            : document.querySelector<HTMLElement>(
                "[data-medication-add-action]",
              );
        }}
        title={editing ? "Edit Medication" : "Add Medication"}
        headerVariant="medication"
        headerActions={
          <MedicationDialogActions
            key={formDraftKey}
            medicationName={editing?.name ?? "New Medication"}
            draftName={formDraft?.draftKey === formDraftKey ? formDraft.name : undefined}
            resetDisabled={busy || !canResetDraft}
            archiveDisabled={busy}
            archived={editing?.archived}
            onReset={() =>
              formControls.current?.draftKey === formDraftKey
                ? formControls.current.resetDraft()
                : false
            }
            onArchive={editing ? () => changeRotation(editing) : undefined}
          />
        }
        description={
          editing
            ? "Update details, then review the look. Changes also update linked past doses; recorded quantities and times stay as entered."
            : "Set the name, strength and usual amount. An ingredient is optional; preview your symbol and color below."
        }
      >
        {open && editing && <MedicationStockSection key={editing.id} med={editing} />}
        {open && (
          <MedicationForm
            key={editing?.id ?? "new"}
            medication={editing}
            controlsRef={formControls}
            onDraftAvailabilityChange={setFormDraft}
            onSaved={() => closeDialog(medicationDialog ?? undefined)}
          />
        )}
      </ResponsiveModal>
    </div>
  );
}
