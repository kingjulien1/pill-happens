/** A ten-minute reading history independent of toast admission, dismissal and undo. */
export type RecentNotice = {
  key: string;
  createdAt: number;
  heading: string;
  message: string;
};
export const recentWindow = 10 * 60_000;
const empty: readonly RecentNotice[] = [];
let entries = empty;
let prefix: string | null = null;
let expiry: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export const recentSnapshot = () => entries;
export const emptyRecentSnapshot = () => empty;
export function subscribeRecent(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function publish(next: readonly RecentNotice[]) {
  clearTimeout(expiry);
  const now = Date.now();
  entries = next
    .filter((item) => item.createdAt + recentWindow > now)
    .sort((a, b) => b.createdAt - a.createdAt);
  const oldest = entries.at(-1);
  if (oldest)
    expiry = setTimeout(
      () => refreshRecent(),
      oldest.createdAt + recentWindow - now,
    );
  listeners.forEach((listener) => listener());
}

function storagePrefix(scope: string) {
  return `journal-recent:v1:${encodeURIComponent(scope)}:`;
}

/** One key per event prevents simultaneous tabs from replacing each other's notices. */
export function refreshRecent() {
  if (!prefix) {
    publish(entries);
    return;
  }
  const next = new Map(
    entries
      .filter((item) => item.createdAt + recentWindow > Date.now())
      .map((item) => [item.key, item]),
  );
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      let item: RecentNotice | null;
      try {
        item = JSON.parse(localStorage.getItem(key) ?? "null");
      } catch {
        localStorage.removeItem(key);
        continue;
      }
      if (
        item &&
        key === prefix + item.key &&
        Number.isFinite(item.createdAt) &&
        typeof item.heading === "string" &&
        typeof item.message === "string" &&
        item.createdAt + recentWindow > Date.now()
      )
        next.set(item.key, item);
      else localStorage.removeItem(key);
    }
  } catch {
    /* Private or full storage still permits in-memory history. */
  }
  publish([...next.values()]);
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
    /* Storage is optional. */
  }
}
export function recentStorageChanged(key: string | null) {
  if (key === null) {
    publish(empty);
    refreshRecent();
  } else if (prefix && key.startsWith(prefix)) refreshRecent();
}
export function recordRecent(item: RecentNotice) {
  if (
    item.createdAt + recentWindow <= Date.now() ||
    entries.some((previous) => previous.key === item.key)
  )
    return;
  if (prefix) {
    try {
      localStorage.setItem(prefix + item.key, JSON.stringify(item));
    } catch {
      /* Keep this tab usable. */
    }
  }
  publish([item, ...entries]);
}
