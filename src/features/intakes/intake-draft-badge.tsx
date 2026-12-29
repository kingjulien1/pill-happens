"use client";

import { useMemo } from "react";
import { Layers } from "lucide-react";
import type { WorkspaceSnapshot } from "@/lib/journal-drafts";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import { useJournalState } from "@/providers/journal-provider";
import { newIntakeDrafts, savedIntakeEdits } from "./lib/intake-form-draft";
import styles from "./intake-draft-badge.module.css";

const savedDrafts = (snapshot: WorkspaceSnapshot) =>
  snapshot.hydrated ? snapshot.drafts : null;

/** Number of drafts available when this launcher opens. */
export function useIntakeDraftCount() {
  const { data } = useJournalState();
  const { store } = useJournalWorkspace();
  const drafts = useWorkspaceSnapshot(store, savedDrafts);
  return useMemo(
    () =>
      drafts && data
        ? newIntakeDrafts(drafts).length +
          savedIntakeEdits(drafts, data.intakes).length
        : 0,
    [drafts, data],
  );
}

export function IntakeDraftBadge({ id }: { id: string }) {
  const count = useIntakeDraftCount();
  if (!count) return <span id={id} hidden />;
  return (
    <span id={id} className={styles.badge}>
      <Layers aria-hidden="true" strokeWidth={((2 * 8) / 9) * (1 + 1 / 4.25)} />
      <b>{count}</b>
      <span>
        <span className="sr-only">saved intake </span>
        {count === 1 ? "draft" : "drafts"}
      </span>
    </span>
  );
}
