"use client";

import { useMemo } from "react";
import { File, Files } from "lucide-react";
import type { WorkspaceSnapshot } from "@/lib/journal-drafts";
import {
  useJournalWorkspace,
  useWorkspaceSnapshot,
} from "@/providers/journal-drafts";
import { isIntakeFormDraft } from "./lib/intake-form-draft";
import styles from "./intake-draft-badge.module.css";

const savedDrafts = (snapshot: WorkspaceSnapshot) =>
  snapshot.hydrated ? snapshot.drafts : null;

/** All saved intake forms in this journal, including earlier days and unfinished edits. */
export function IntakeDraftBadge({ id }: { id: string }) {
  const { store } = useJournalWorkspace();
  const drafts = useWorkspaceSnapshot(store, savedDrafts);
  const count = useMemo(
    () =>
      drafts &&
      Object.entries(drafts).filter(
        ([key, record]) =>
          key.startsWith("intake:") && isIntakeFormDraft(record.value),
      ).length,
    [drafts],
  );
  if (count === null) return <span id={id} hidden />;
  const Icon = count ? Files : File;
  return (
    <span
      id={id}
      className={styles.badge}
      data-empty={count === 0 || undefined}
    >
      <Icon aria-hidden="true" size={11} strokeWidth={2} />
      <b>{count}</b>
      <span>
        <span className="sr-only">saved intake </span>
        {count === 1 ? "draft" : "drafts"}
      </span>
    </span>
  );
}
