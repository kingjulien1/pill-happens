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
import styles from "./intake-draft-status.module.css";

const labels = {
  empty: "Drafts save as you type",
  pinned: "Time pinned for your next intake",
  pending: "Draft saved on device · Waiting to sync",
  saving: "Draft saved on device · Syncing…",
  synced: "Draft saved & synced",
  offline: "Draft saved on device · Sync will retry",
  full: "Draft saved on device · Couldn’t upload this version",
  conflict: "Two draft versions",
  memory: "Device storage unavailable · Keep this form open",
  syncedMemory: "Draft synced · Device storage unavailable",
};

export function IntakeDraftStatus({
  draftKey,
  sharedPin,
  storage,
  timezone,
}: {
  draftKey?: string;
  sharedPin: boolean;
  storage: DraftStorageStatus;
  timezone: string;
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
  const stamp = phase === "synced" && updatedAt ? new Date(updatedAt) : null;
  return (
    <div className={styles.receipt} data-intake-draft-status={phase}>
      <span role="status">
        {labels[phase]}
        {stamp && (
          <>
            {" "}
            ·{" "}
            <time dateTime={stamp.toISOString()}>
              {stamp.toLocaleTimeString("en-GB", {
                timeZone: timezone,
                hour: "2-digit",
                minute: "2-digit",
                hourCycle: "h23",
              })}
            </time>
          </>
        )}
      </span>
      {conflict && (
        <button type="button" onClick={() => reviewDraftVersions(conflict.key)}>
          Review versions
        </button>
      )}
    </div>
  );
}
