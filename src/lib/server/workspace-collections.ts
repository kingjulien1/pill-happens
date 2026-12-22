import { createHash } from "node:crypto";

/** Frame only the collections missing from the caller's last authenticated snapshot.
 * The current key set also tells the client which optional collections disappeared.
 * A missing or unreadable manifest falls back to sending every collection. */
export function collectionBatch(snapshot: string, known: string | null) {
  let previous: Record<string, unknown> | null = null;
  if (known) {
    try {
      previous = JSON.parse(known);
    } catch {
      /* Treat an obsolete cache format as a cold start. */
    }
  }
  const versions: Record<string, string> = {};
  const changed: string[] = [];
  for (const line of snapshot.split("\n")) {
    const key = line.slice(0, line.indexOf("\t"));
    const version = createHash("sha256").update(line).digest("base64url");
    versions[key] = version;
    if (previous?.[key] !== version) changed.push(line);
  }
  return { versions, body: changed.join("\n") };
}
