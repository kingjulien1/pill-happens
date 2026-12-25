import {
  CloudCheck,
  CloudOff,
  CloudUpload,
  Files,
  Link2,
  Smartphone,
  ArrowRight,
  NotebookPen,
  Pin,
  TriangleAlert,
} from "lucide-react";
import { useCallback, type ReactNode } from "react";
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
  resetButton,
}: {
  draftKey?: string;
  sharedPin: boolean;
  storage: DraftStorageStatus;
  timezone: string;
  resetButton: ReactNode;
}) {
  const { store } = useJournalWorkspace();
  const { state } = useDraftSyncState();
  const select = useCallback(
    (workspace: WorkspaceSnapshot) => {
      const keys = [draftKey, sharedPin ? INTAKE_TIMING_KEY : undefined].filter(
        (key): key is string => !!key,
      );
      return {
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
  const { synced, updatedAt } = useWorkspaceSnapshot(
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
      <Link2 aria-hidden className={styles.connector} />
      <span className={styles.mark} aria-hidden>
        <Icon size={20} />
      </span>
      <div className={styles.copy}>
        <strong role="status">{title}</strong>
        {stamp && draftKey && (
          <span className={styles.stamp}>
            Edited <time dateTime={stamp.toISOString()} title={stamp.toLocaleString("en-GB", {timeZone: timezone})}>
              {stamp.toLocaleTimeString("en-GB", {timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23"})}
            </time>
          </span>
        )}
        {draftKey && <div className={styles.path} aria-label="Draft storage">
          <span><Smartphone />{storage === "saved" ? "On device" : "In memory"}</span>
          <ArrowRight aria-hidden />
          <span data-synced={synced}><Icon />{synced ? "In journal" : phase === "saving" ? "Uploading" : phase === "pending" ? "Queued" : "Sync paused"}</span>
        </div>}
        {(!draftKey || !["pending", "saving", "synced"].includes(phase)) && <p>{detail}</p>}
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
      {resetButton}
    </section>
  );
}
