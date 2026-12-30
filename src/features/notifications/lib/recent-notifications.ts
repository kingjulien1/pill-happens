import { z } from "zod";
import { currentNotificationCategoryLabels, journalNotificationDescriptor } from "./journal-notification-descriptor";

/** Only presentation is archived. Undo receipts, callbacks, live clocks and action commands never enter this schema. */
const historyRecord = journalNotificationDescriptor
  .pick({
    heading: true,
    message: true,
    kind: true,
    variant: true,
    details: true,
  })
  .partial({ kind: true })
  .extend({ key: z.string(), createdAt: z.number().int().nonnegative() })
  .transform(currentNotificationCategoryLabels);
export type RecentNotice = z.infer<typeof historyRecord>;
// Allow an open page to keep its frozen lower edge throughout even a 25-hour DST day.
const retention = 26 * 60 * 60_000;
const empty: readonly RecentNotice[] = [];
let entries = empty;
let prefix: string | null = null;
const listeners = new Set<() => void>();
export const recentSnapshot = (scope: string) =>
  prefix === storagePrefix(scope) ? entries : empty;
export const emptyRecentSnapshot = () => empty;
export function subscribeRecent(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function publish(next: readonly RecentNotice[]) {
  if (
    next.length === entries.length &&
    next.every((item, i) => item === entries[i])
  )
    return;
  entries = next;
  listeners.forEach((listener) => listener());
}
function storagePrefix(scope: string) {
  return `journal-recent:v1:${encodeURIComponent(scope)}:`;
}

/** Immutable, per-issuance keys avoid lost updates between tabs. Older text-only records load as neutral notices. */
export function refreshRecent() {
  if (!prefix) return;
  const cutoff = Date.now() - retention;
  const next = new Map(
    entries
      .filter((item) => item.createdAt > cutoff)
      .map((item) => [item.key, item]),
  );
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix) || next.has(key.slice(prefix.length)))
        continue;
      let raw: unknown;
      try {
        raw = JSON.parse(localStorage.getItem(key) ?? "null");
      } catch {
        raw = null;
      }
      const parsed = historyRecord.safeParse(raw);
      if (
        parsed.success &&
        key === prefix + parsed.data.key &&
        parsed.data.createdAt > cutoff
      )
        next.set(parsed.data.key, parsed.data);
      else localStorage.removeItem(key);
    }
  } catch {
    /* History remains readable in this tab when storage is unavailable. */
  }
  publish(
    [...next.values()].sort(
      (a, b) => b.createdAt - a.createdAt || a.key.localeCompare(b.key),
    ),
  );
}
export function bindRecent(scope: string | null) {
  prefix = scope ? storagePrefix(scope) : null;
  publish(empty);
  if (prefix) refreshRecent();
}
export function clearRecent(scope: string) {
  const target = storagePrefix(scope);
  if (prefix === target) bindRecent(null);
  try {
    for (const key of Object.keys(localStorage))
      if (key.startsWith(target)) localStorage.removeItem(key);
  } catch {
    /* Optional local storage. */
  }
}
export function recentStorageChanged(key: string | null) {
  if (!prefix) return;
  if (key === null) {
    publish(empty);
    refreshRecent();
  } else if (key.startsWith(prefix)) refreshRecent();
}
export function recordRecent(item: RecentNotice, scope?: string) {
  if (
    !prefix || (scope !== undefined && prefix !== storagePrefix(scope)) ||
    item.createdAt <= Date.now() - retention ||
    entries.some((prior) => prior.key === item.key)
  )
    return;
  if (
    entries.length &&
    entries[entries.length - 1].createdAt <= Date.now() - retention
  )
    refreshRecent();
  const key = prefix + item.key;
  try {
    localStorage.setItem(key, JSON.stringify(item));
  } catch {
    // An unusually large receipt can exceed device quota. Prefer a durable face to losing the notice.
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ ...item, details: undefined }),
      );
    } catch {
      /* Keep the complete in-memory record. */
    }
  }
  publish(
    [item, ...entries].sort(
      (a, b) => b.createdAt - a.createdAt || a.key.localeCompare(b.key),
    ),
  );
}
