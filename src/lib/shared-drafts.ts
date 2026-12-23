/** Reconcile each form independently against the last revision this device acknowledged.
 * Missing records represent deletions. A stale offline device cannot restore a submitted
 * draft unless someone actually edited that copy while disconnected.
 */
import { sharedDraftKey, type DraftRecord } from "./journal-drafts";

export type DraftDocument = {
  version: number;
  drafts: Record<string, DraftRecord>;
};
export type DraftChanges = Record<string, DraftRecord | null>;

export function revision(record?: DraftRecord | null) {
  return (record && (record.revision ?? String(record.updatedAt))) || undefined;
}

export function reconcileDrafts(
  local: DraftDocument["drafts"],
  bases: Record<string, string>,
  remote: DraftDocument["drafts"],
) {
  const upload: DraftChanges = {};
  const download: DraftChanges = {};
  const acknowledge: Record<string, string | undefined> = {};
  const conflicts: string[] = [];
  for (const key of new Set([
    ...Object.keys(local),
    ...Object.keys(bases),
    ...Object.keys(remote),
  ])) {
    if (!sharedDraftKey(key)) continue;
    const here = revision(local[key]);
    const there = revision(remote[key]);
    const base = bases[key];
    if (here === there) {
      if (base !== there) acknowledge[key] = there;
    } else if (here === base) {
      download[key] = remote[key] ?? null;
      acknowledge[key] = there;
    } else if (there === base) {
      upload[key] = local[key] ?? null;
    } else {
      conflicts.push(key);
    }
  }
  return { upload, download, acknowledge, conflicts };
}
