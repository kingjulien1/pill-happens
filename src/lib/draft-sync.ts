import { type DraftWorkspace, type DraftRecord } from "./journal-drafts";
import { reconcileDrafts, revision, type DraftDocument } from "./shared-drafts";
import { isIntakeFormDraft } from "@/features/intakes/lib/intake-form-draft";

type Status = "pending" | "saving" | "synced" | "offline" | "full" | "conflict";
type Conflict = { key: string; local?: DraftRecord; remote?: DraftRecord };
type State = { status: Status; conflicts: Conflict[] };
const initial: State = { status: "pending", conflicts: [] };

/** A single debounced writer per mounted journal. Local edits remain durable while
 * offline. Version checks serialize remote patches; only acknowledged keys advance.
 */
export function createDraftSync(store: DraftWorkspace) {
  let state = initial;
  let wake = () => {};
  const listeners = new Set<() => void>();
  const publish = (status: Status, conflicts: Conflict[] = state.conflicts) => {
    if (status === state.status && conflicts === state.conflicts) return;
    state = { status, conflicts };
    listeners.forEach((fn) => fn());
  };

  return {
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    read: () => state,
    server: () => initial,
    resolve(conflict: Conflict, choice: "local" | "remote") {
      store.synchronize();
      const local = store.getSnapshot().drafts[conflict.key];
      if (
        state.conflicts.includes(conflict) &&
        revision(local) === revision(conflict.local)
      ) {
        const { key, remote } = conflict;
        store.applyShared(
          choice === "remote" ? { [key]: remote ?? null } : {},
          { [key]: revision(remote) },
        );
        publish(
          "pending",
          state.conflicts.filter((c) => c !== conflict),
        );
      }
      wake();
    },
    start() {
      // Give a pre-sync intake its permanent submission ID before sharing its first copy.
      store.synchronize();
      const restored = store.getSnapshot();
      if (restored.status !== "error") {
        for (const [key, record] of Object.entries(restored.drafts)) {
          if (
            /^intake:(new|reminder):/.test(key) &&
            isIntakeFormDraft(record.value) &&
            !record.value.submissionId
          ) {
            store.setDraft(key, {
              ...record.value,
              submissionId: crypto.randomUUID(),
            });
          }
        }
      }
      const headers = { "x-draft-scope": store.getSnapshot().scope };
      let remote: DraftDocument | undefined;
      let active = true;
      let running = false;
      let again = false;
      let timer: ReturnType<typeof setTimeout>;
      const controller = new AbortController();
      let previous = store.getSnapshot().drafts;
      function schedule(delay = 650) {
        clearTimeout(timer);
        if (active) timer = setTimeout(run, delay);
      }

      async function exchange() {
        if (!active) return;
        const response = await fetch("/api/drafts", {
          cache: "no-store",
          signal: controller.signal,
          headers: remote
            ? { ...headers, "if-none-match": `"${remote.version}"` }
            : headers,
        });
        if (response.status !== 304) {
          if (!response.ok) throw new Error("Cannot read drafts");
          remote = (await response.json()) as DraftDocument;
        }
        if (!active || !remote) return;
        store.synchronize();
        const local = store.getSnapshot();
        // Damaged device storage must never be interpreted as intentional deletions.
        if (local.status === "error") {
          publish("full");
          return;
        }
        const { upload, download, acknowledge, conflicts } = reconcileDrafts(
          local.drafts,
          local.draftBases,
          remote.drafts,
        );
        if (Object.keys(acknowledge).length)
          store.applyShared(download, acknowledge);
        const unresolved = conflicts.map((key) => ({
          key,
          local: local.drafts[key],
          remote: remote!.drafts[key],
        }));
        if (Object.keys(upload).length) {
          publish("saving", unresolved);
          const saved = await fetch("/api/drafts", {
            method: "PATCH",
            signal: controller.signal,
            headers: { ...headers, "Content-Type": "application/json" },
            body: JSON.stringify({ version: remote.version, changes: upload }),
          });
          if (!active) return;
          if (saved.status === 409) {
            remote = undefined;
            again = true;
            return;
          }
          if (saved.status === 413) {
            publish("full", unresolved);
            return;
          }
          if (!saved.ok) throw new Error("Cannot save drafts");
          const { version } = await saved.json();
          if (!active) return;
          for (const [key, record] of Object.entries(upload)) {
            if (record) remote.drafts[key] = record;
            else delete remote.drafts[key];
          }
          remote.version = version;
          // Newer local edits made during the request still differ from this base.
          store.applyShared(
            {},
            Object.fromEntries(
              Object.entries(upload).map(([key, record]) => [
                key,
                revision(record),
              ]),
            ),
          );
        }
        const latest = store.getSnapshot();
        const pending =
          Object.keys(
            reconcileDrafts(latest.drafts, latest.draftBases, remote.drafts)
              .upload,
          ).length > 0;
        if (pending) again = true;
        publish(
          unresolved.length ? "conflict" : pending ? "pending" : "synced",
          unresolved,
        );
      }
      async function run() {
        if (!active) return;
        if (running) {
          again = true;
          return;
        }
        running = true;
        try {
          if (navigator.locks)
            await navigator.locks.request(
              store.storageKey + ":sync",
              { signal: controller.signal },
              exchange,
            );
          else await exchange();
        } catch {
          if (active) publish("offline");
        } finally {
          running = false;
          if (again) {
            again = false;
            schedule();
          }
        }
      }
      wake = () => schedule(0);
      const visibility = () => {
        if (!document.hidden) wake();
      };
      const unsubscribe = store.subscribe(() => {
        const drafts = store.getSnapshot().drafts;
        if (drafts !== previous) {
          previous = drafts;
          if (state.status === "synced") publish("pending");
          schedule();
        }
      });
      const poll = setInterval(visibility, 30_000);
      window.addEventListener("online", wake);
      window.addEventListener("focus", wake);
      document.addEventListener("visibilitychange", visibility);
      wake();
      return () => {
        active = false;
        controller.abort();
        clearTimeout(timer);
        clearInterval(poll);
        unsubscribe();
        window.removeEventListener("online", wake);
        window.removeEventListener("focus", wake);
        document.removeEventListener("visibilitychange", visibility);
      };
    },
  };
}

export const draftSyncLabel: Record<Status, string> = {
  pending: "Waiting to sync",
  saving: "Syncing drafts…",
  synced: "Drafts synced",
  offline: "Sync paused · retries automatically",
  full: "Draft storage needs attention",
  conflict: "Choose a draft version",
};
