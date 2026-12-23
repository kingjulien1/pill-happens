import { createHash } from "node:crypto";

export function draftScope(journalId: string) {
  return createHash("sha256")
    .update(`pill-workspace-v1:${journalId}`)
    .digest("hex");
}
