"use client";

import { useRef, useState } from "react";
import { ActionIcon } from "@/components/icons/action-icon";
import { SecondaryIntakeButton } from "@/components/buttons/secondary-intake-button";
import dialogButtonStyles from "@/components/buttons/dialog-primary-button.module.css";
import { sameDraftRevision } from "@/lib/journal-drafts";
import { toast } from "@/features/notifications/journal-toast";
import { useJournalState } from "@/providers/journal-provider";
import {
  DraftStatus,
  useJournalWorkspace,
  usePersistentDraft,
} from "@/providers/journal-drafts";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { intakeLaunchFace } from "@/lib/design/today-control-paint";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function timezoneDraft(value: unknown): value is { timezone: string } {
  return Boolean(
    value &&
    typeof value === "object" &&
    "timezone" in value &&
    typeof value.timezone === "string" &&
    value.timezone.length <= 128,
  );
}

function JournalPreferencesForm({ onSaved }: { onSaved: () => void }) {
  const { data, mutate, busy } = useJournalState();
  const saving = useRef(false);
  const { store } = useJournalWorkspace();
  const draft = usePersistentDraft(
    "preferences",
    () => ({ timezone: data!.settings.timezone }),
    timezoneDraft,
  );
  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy || saving.current) return;
        saving.current = true;
        const submitted = store.getSnapshot().drafts.preferences;
        const beforePreview = data
          ? { kind: "timezone" as const, timeZone: data.settings.timezone }
          : undefined;
        try {
          const saved = await mutate(
            "settings",
            { timezone: draft.value.timezone },
            "PATCH",
          );
          store.synchronize();
          if (
            sameDraftRevision(submitted, store.getSnapshot().drafts.preferences)
          ) {
            draft.clearDraft();
          }
          toast.success("Timezone updated for your journal.", {
            journalScope: saved.notificationScope,
            ...(saved.unchanged ? { variant: "unchanged" as const } : {}),
            heading: "Journal timezone updated.",
            details: {
              preview: {
                ...(beforePreview ? { before: beforePreview } : {}),
                after: {
                  kind: "timezone",
                  timeZone: saved.data.settings.timezone,
                },
              },
              paragraphs: [
                "Saved instants stay unchanged. This timezone now controls displayed times and the local 06:00 tracking-day boundary, so some entries may appear on a different day.",
              ],
              facts: [
                { label: "Journal Timezone", value: draft.value.timezone },
              ],
              links: [
                { label: "Daily Log", href: "/" },
                { label: "Past Days", href: "/history" },
              ],
              footer: "Undo restores the timezone used before this change.",
            },
            ...(saved.undo
              ? {
                  undo: {
                    label: "Undo Timezone",
                    onUndo: saved.undo,
                    receipt: saved.receipt,
                  },
                }
              : {}),
          });
          onSaved();
        } catch {
          /* The provider displays the error; the draft stays available. */
        } finally {
          saving.current = false;
        }
      }}
    >
      <div className="form-field">
        <Label htmlFor="timezone">Journal Timezone</Label>
        <Input
          id="timezone"
          value={draft.value.timezone}
          onChange={(event) => draft.setValue({ timezone: event.target.value })}
          disabled={busy}
          maxLength={128}
          list="timezones"
          required
          className="h-11 rounded-xl px-3 text-base md:text-sm"
        />
        <datalist id="timezones">
          {[
            "Europe/Vienna",
            "Europe/London",
            "Europe/Berlin",
            "America/New_York",
            "America/Los_Angeles",
            "Asia/Tokyo",
            "Australia/Sydney",
            "UTC",
          ].map((zone) => (
            <option key={zone} value={zone} />
          ))}
        </datalist>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Use an IANA timezone such as Europe/Vienna. Daylight-saving changes
          are handled automatically.
        </p>
      </div>

      <div className={dialogButtonStyles.formFooter} data-draft-action-footer>
        <SecondaryIntakeButton
          face={intakeLaunchFace(data?.medications ?? [])}
          type="submit"
          disabled={busy}
          pending={busy}
        >
          {busy ? "Saving preferences…" : "Save preferences"}
        </SecondaryIntakeButton>
        <DraftStatus
          hasDraft={draft.hasDraft}
          status={draft.status}
          restored={draft.restored}
          onReset={
            busy
              ? undefined
              : () => draft.resetDraft({ timezone: data!.settings.timezone })
          }
        />
      </div>
    </form>
  );
}

export function JournalPreferences() {
  const { signOut, busy, notificationScope } = useJournalState();
  const { dialog, openDialog, closeDialog } = useJournalWorkspace();
  const open = dialog?.kind === "preferences";
  const [saving, setSaving] = useState(false);
  async function logout() {
    setSaving(true);
    try {
      await signOut();
    } catch {
      toast.error("Check your connection, then try again from Preferences.", {
        journalScope: notificationScope,
        heading: "Sign-out not confirmed.",
        details: {
          paragraphs: [
            "The app could not confirm that sign-out finished. Keep this page open and try signing out again when your connection is available.",
          ],
        },
      });
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <div className="canvas-copy mt-8 flex items-center justify-center gap-4">
        <Button
          navigation
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<a href="/api/export" download />}
          className="flex min-h-11 items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground h-auto p-0"
        >
          <ActionIcon name="export" className="size-4" />
          Export journal
        </Button>
        <span className="h-3 w-px bg-border" />
        <Button
          variant="ghost"
          size="sm"
          className="flex min-h-11 items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground p-0 font-medium"
          onClick={() => openDialog({ kind: "preferences" })}
        >
          <ActionIcon name="settings" className="size-4" />
          Preferences
        </Button>
      </div>
      <ResponsiveModal
        open={open}
        onOpenChange={(next) => {
          if (!next && dialog?.kind === "preferences") closeDialog(dialog);
        }}
        scrollKey="preferences"
        title="Preferences"
        context="Your Journal"
        description="Your day begins at 06:00 in this timezone. Changing it regroups all of your entries."
      >
        {open && <JournalPreferencesForm onSaved={() => closeDialog(dialog)} />}
        <div className="mt-5 border-t pt-4">
          <Button
            variant="ghost"
            disabled={saving || busy}
            className="h-11 w-full gap-2 text-xs text-muted-foreground"
            onClick={() => void logout()}
          >
            <ActionIcon name="signOut" />
            Sign out
          </Button>
        </div>
      </ResponsiveModal>
    </>
  );
}
