"use client";

import { useMemo } from "react";
import { Layers } from "lucide-react";
import type { WorkspaceSnapshot } from "@/lib/journal-drafts";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import { newIntakeDrafts } from "./lib/intake-form-draft";
import styles from "./intake-draft-badge.module.css";

const savedDrafts = (snapshot: WorkspaceSnapshot) =>
  snapshot.hydrated ? snapshot.drafts : null;

/** Number of drafts available when this launcher opens. */
export function IntakeDraftBadge({ id }: { id: string }) {
  const { store } = useJournalWorkspace();
  const drafts = useWorkspaceSnapshot(store, savedDrafts);
  const count = useMemo(() => drafts && newIntakeDrafts(drafts).length, [drafts]);
  if (count === null) return <span id={id} hidden />;
  return (
    <span
      id={id}
      className={styles.badge}
      data-empty={count === 0 || undefined}
    >
      <Layers aria-hidden="true" strokeWidth={2 * 8 / 9 * (1 + 1 / 4.25)} />
      <b>{count}</b>
      <span>
        <span className="sr-only">saved intake </span>
        {count === 1 ? "draft" : "drafts"}
      </span>
    </span>
  );
}
