import {
  CloudCheck,
  CloudOff,
  CloudUpload,
  Files,
  ArrowUpRight,
  Layers,
  Smartphone,
  ArrowRight,
  NotebookPen,
  Pin,
  TriangleAlert,
} from "lucide-react";
import { useCallback } from "react";
import { shallowEqual } from "@/lib/external-store-selector";
import {
  type DraftStorageStatus,
  type WorkspaceSnapshot,
} from "@/lib/journal-drafts";
import { revision } from "@/lib/shared-drafts";
import {
  reviewDraftVersions,
  useDraftSyncState,
} from "@/providers/draft-sync-status";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import { INTAKE_TIMING_KEY } from "../lib/intake-timing";
import { isIntakeFormDraft } from "../lib/intake-form-draft";
import styles from "./intake-draft-status.module.css";

const states = {
  empty: {
    Icon: NotebookPen,
    title: "No draft yet",
    detail: "Edits save automatically.",
  },
  pinned: {
    Icon: Pin,
    title: "Time pinned",
    detail: "This time will be reused across intake forms.",
  },
  pending: {
    Icon: CloudUpload,
    title: "Draft waiting to sync",
    detail: "Your latest changes are queued for your journal.",
  },
  saving: {
    Icon: CloudUpload,
    title: "Syncing draft",
    detail: "Sending this version to your journal.",
  },
  synced: {
    Icon: CloudCheck,
    title: "Draft saved & synced",
    detail: "You can pick up here on another signed-in device.",
  },
  offline: {
    Icon: CloudOff,
    title: "Sync paused",
    detail: "Sync will retry when your journal is reachable.",
  },
  full: {
    Icon: TriangleAlert,
    title: "Draft needs attention",
    detail: "Your journal couldn’t store this version.",
  },
  conflict: {
    Icon: Files,
    title: "Two draft versions",
    detail: "This entry has different edits on another device.",
  },
  memory: {
    Icon: TriangleAlert,
    title: "Device storage unavailable",
    detail: "Keep this form open to preserve your changes.",
  },
  syncedMemory: {
    Icon: CloudCheck,
    title: "Draft synced",
    detail: "Your journal has this version. Device storage is unavailable.",
  },
};

export function IntakeDraftStatus({
  draftKey,
  sharedPin,
  storage,
  timezone,
  name,
}: {
  draftKey?: string;
  sharedPin: boolean;
  storage: DraftStorageStatus;
  timezone: string;
  name?: string;
}) {
  const { store } = useJournalWorkspace();
  const { state } = useDraftSyncState();
  const select = useCallback(
    (workspace: WorkspaceSnapshot) => {
      const keys = [draftKey, sharedPin ? INTAKE_TIMING_KEY : undefined].filter(
        (key): key is string => !!key,
      );
      const others = Object.entries(workspace.drafts).filter(
        ([key, record]) =>
          key !== draftKey &&
          key.startsWith("intake:") &&
          isIntakeFormDraft(record.value),
      );
      return {
        otherCount: others.length,
        otherSynced: others.filter(
          ([key, record]) => revision(record) === workspace.draftBases[key],
        ).length,
        synced:
          keys.length > 0 &&
          keys.every((key) => {
            const version = revision(workspace.drafts[key]);
            return !!version && version === workspace.draftBases[key];
          }),
        updatedAt: Math.max(
          0,
          ...keys.map((key) => workspace.drafts[key]?.updatedAt ?? 0),
        ),
      };
    },
    [draftKey, sharedPin],
  );
  const { synced, updatedAt, otherCount, otherSynced } = useWorkspaceSnapshot(
    store,
    select,
    shallowEqual,
  );
  const conflict = state.conflicts.find(
    (item) =>
      item.key === draftKey || (sharedPin && item.key === INTAKE_TIMING_KEY),
  );
  function status() {
    if (conflict) return "conflict";
    if (storage !== "saved") return synced ? "syncedMemory" : "memory";
    if (!draftKey) return sharedPin ? "pinned" : "empty";
    if (synced) return "synced";
    if (state.status === "conflict" || state.status === "synced")
      return "pending";
    return state.status;
  }
  const phase = status();
  const { Icon, title, detail } = states[phase];
  const stamp = updatedAt ? new Date(updatedAt) : null;
  return (
    <section
      className={styles.card}
      aria-label="Intake draft"
      data-intake-draft-status={phase}
      data-empty={phase === "empty" || undefined}
    >
      <svg
        aria-hidden="true"
        className={styles.connector}
        data-icon="link-interlocked"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m13.3 7 2-2a4 4 0 0 1 5.7 5.6l-4.1 4.1a4 4 0 0 1-5.7 0l-.9-.9" />
        <path d="m10.7 17-2 2A4 4 0 1 1 3 13.4l4.1-4.1a4 4 0 0 1 5.7 0l.9.9" />
      </svg>
      <span className={styles.mark} aria-hidden>
        <Icon size={20} />
      </span>
      <div className={styles.copy}>
        {draftKey && <small className={styles.kicker}>Current draft</small>}
        <strong role="status">
          {phase === "synced" ? name || "Current intake draft" : title}
        </strong>
        {stamp && draftKey && (
          <span className={styles.stamp}>
            Edited{" "}
            <time
              dateTime={stamp.toISOString()}
              title={stamp.toLocaleString("en-GB", { timeZone: timezone })}
            >
              {stamp.toLocaleTimeString("en-GB", {
                timeZone: timezone,
                hour: "2-digit",
                minute: "2-digit",
                hourCycle: "h23",
              })}
            </time>
          </span>
        )}
        {draftKey && (
          <div className={styles.path} aria-label="Draft storage">
            <span>
              <Smartphone />
              {storage === "saved" ? "Saved on device" : "In memory"}
            </span>
            <ArrowRight aria-hidden />
            <span data-synced={synced}>
              {synced ? <CloudCheck /> : <Icon />}
              {synced
                ? "Synced"
                : phase === "saving"
                  ? "Uploading"
                  : phase === "pending"
                    ? "Queued"
                    : "Sync paused"}
            </span>
          </div>
        )}
        {(!draftKey || !["pending", "saving", "synced"].includes(phase)) && (
          <p>{detail}</p>
        )}
        {conflict && (
          <button
            type="button"
            className={styles.review}
            onClick={() => reviewDraftVersions(conflict.key)}
          >
            Review versions
          </button>
        )}
      </div>
      <button
        type="button"
        className={styles.library}
        onClick={(event) => {
          const trigger = event.currentTarget
            .closest("[data-dialog-scroll]")
            ?.querySelector<HTMLElement>("[data-draft-picker-trigger]");
          if (!trigger) return;
          const open =
            trigger.getAttribute("aria-expanded") === "true" ||
            trigger.closest("details")?.open;
          if (!open) trigger.click();
          trigger.focus({ preventScroll: true });
          trigger.scrollIntoView({ block: "center", behavior: "instant" });
        }}
      >
        <Layers aria-hidden size={14} />
        <span>
          {otherCount
            ? `${otherCount} other ${otherCount === 1 ? "draft" : "drafts"} · ${otherSynced} synced`
            : draftKey
              ? "Open saved drafts"
              : "Open drafts"}
        </span>
        <ArrowUpRight aria-hidden size={13} />
      </button>
    </section>
  );
}
