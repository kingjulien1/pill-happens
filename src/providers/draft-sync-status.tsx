"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import { createDraftSync, draftSyncLabel } from "@/lib/draft-sync";
import { useJournalState } from "./journal-provider";

const ConflictDialog = dynamic(() =>
  import("@/components/dialogs/responsive-modal").then(
    (m) => m.ResponsiveModal,
  ),
);
const reviewEvent = "pill:review-draft-conflict";

export const DraftSyncContext = createContext<ReturnType<
  typeof createDraftSync
> | null>(null);
export function useDraftSyncState() {
  const sync = useContext(DraftSyncContext)!;
  return {
    sync,
    state: useSyncExternalStore(sync.subscribe, sync.read, sync.server),
  };
}
export function reviewDraftVersions(key?: string) {
  window.dispatchEvent(new CustomEvent(reviewEvent, { detail: key }));
}
export function SharedDraftStatus() {
  const { state } = useDraftSyncState();
  if (state.conflicts.length)
    return (
      <button
        type="button"
        className="underline"
        onClick={() => reviewDraftVersions()}
      >
        Review draft versions
      </button>
    );
  return <span role="status">{draftSyncLabel[state.status]}</span>;
}

type Difference = { label: string; local: unknown; remote: unknown };

function differences(
  local: unknown,
  remote: unknown,
  label = "",
): Difference[] {
  if (Object.is(local, remote)) return [];
  const fields = (value: unknown) =>
    value !== null && typeof value === "object" ? Object.entries(value) : [];
  const left = new Map(fields(local));
  const right = new Map(fields(remote));
  const keys = new Set([...left.keys(), ...right.keys()]);
  if (!keys.size) return [{ label: label || "Draft", local, remote }];
  return Array.from(keys).flatMap((key) => {
    if (key === "submissionId") return [];
    const name =
      key === "medicationId"
        ? "Medication"
        : key.replace(/([a-z])([A-Z])/g, "$1 $2");
    const child = label ? label + " · " + name : name;
    return differences(left.get(key), right.get(key), child);
  });
}

export function DraftConflictNotice() {
  const { sync, state } = useDraftSyncState();
  const { data } = useJournalState();
  const [preferredKey, setPreferredKey] = useState<string>();
  const conflict =
    state.conflicts.find((item) => item.key === preferredKey) ??
    state.conflicts[0];
  const [deferred, setDeferred] = useState<string | null>(null);
  useEffect(() => {
    const reopen = (event: Event) => {
      setPreferredKey(event instanceof CustomEvent ? event.detail : undefined);
      setDeferred(null);
    };
    window.addEventListener(reviewEvent, reopen);
    return () => window.removeEventListener(reviewEvent, reopen);
  }, []);
  if (!conflict) return null;
  const changed = differences(conflict.local?.value, conflict.remote?.value);
  const display = (label: string, value: unknown) => {
    if (value === undefined || value === null || value === "") return "—";
    if (label === "Medication")
      return (
        data?.medications.find((m) => m.id === value)?.name ??
        "Unavailable medication"
      );
    if (typeof value === "boolean") return value ? "Yes" : "No";
    return typeof value === "object" ? "Empty" : String(value);
  };
  const describe = (record: typeof conflict.local) =>
    record
      ? new Date(record.updatedAt).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "Discarded";
  return (
    <ConflictDialog
      open={deferred !== conflict.key}
      onOpenChange={(open) => setDeferred(open ? null : conflict.key)}
      title="Two draft versions"
      context={conflict.key.split(":")[0]}
      description="Both devices changed this draft. Compare the versions and choose which one to keep. Closing this window keeps both while you decide."
      showFooterNavigation={false}
    >
      <details className="mb-4 rounded-lg bg-violet-300/10 p-3 text-xs">
        <summary>Compare changes</summary>
        <div className="mt-3 grid grid-cols-2 gap-3 font-semibold">
          <span>This device</span>
          <span>Shared version</span>
        </div>
        <dl className="max-h-64 overflow-auto">
          {changed.map(({ label, local, remote }) => (
            <div key={label} className="mt-2 border-t border-current/10 pt-2">
              <dt className="mb-1 capitalize opacity-70">{label}</dt>
              <dd className="grid grid-cols-2 gap-3 whitespace-pre-wrap [overflow-wrap:anywhere]">
                <span>{display(label, local)}</span>
                <span>{display(label, remote)}</span>
              </dd>
            </div>
          ))}
        </dl>
        {!changed.length && (
          <p className="mt-2">Both copies have the same visible fields.</p>
        )}
      </details>
      <div className="grid grid-cols-2 gap-2">
        {(["local", "remote"] as const).map((choice) => (
          <button
            type="button"
            className="rounded-lg bg-violet-300/15 p-2"
            key={choice}
            onClick={() => sync.resolve(conflict, choice)}
          >
            {choice === "local" ? "Keep this device" : "Keep shared version"}
            <small className="block">{describe(conflict[choice])}</small>
          </button>
        ))}
      </div>
    </ConflictDialog>
  );
}
