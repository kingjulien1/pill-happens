import type { AppData } from "./domain";

/** The authenticated export keeps the complete record. Revision originals and
 * model caches are server-only and can be large on older journals.
 * Each line frames one JSON collection. JSON escaping keeps tabs/newlines in
 * notes inside their field, without nesting and escaping the entire document. */
export function encodeJournalSnapshot(data: AppData) {
  return Object.entries(data)
    .filter(
      ([key, value]) =>
        value !== undefined &&
        key !== "journalEditing" &&
        key !== "reflectionInsights",
    )
    .map(([key, value]) => key + "\t" + JSON.stringify(value))
    .join("\n");
}

/** Decode collections on first access, preserving the ordinary enumerable
 * AppData interface. Once read, a plain value replaces the getter so dialogs
 * share object identity and their WeakMap indexes. Each getter retains only
 * its collection's source until first read. */
export function decodeJournalSnapshot(
  text: string,
  previous?: { data: AppData; retained: readonly string[] },
): AppData {
  const snapshot = {} as AppData;
  // Copy lazy descriptors without parsing untouched collections. Omitted keys
  // are deletions and must never leak through from an older revision.
  if (previous)
    for (const key of previous.retained) {
      const descriptor = Object.getOwnPropertyDescriptor(previous.data, key);
      if (!descriptor) throw new Error("Missing cached journal collection");
      Object.defineProperty(snapshot, key, descriptor);
    }
  for (const line of text ? text.split("\n") : []) {
    const split = line.indexOf("\t");
    if (split < 1) throw new Error("Incomplete journal snapshot");
    const key = line.slice(0, split),
      source = line.slice(split + 1);
    Object.defineProperty(snapshot, key, {
      enumerable: true,
      configurable: true,
      get() {
        const value: unknown = JSON.parse(source);
        Object.defineProperty(this, key, {
          enumerable: true,
          configurable: true,
          writable: true,
          value,
        });
        return value;
      },
    });
  }
  for (const key of ["settings", "medications", "intakes", "goals"])
    if (!Object.hasOwn(snapshot, key))
      throw new Error("Incomplete journal snapshot");
  return snapshot;
}
