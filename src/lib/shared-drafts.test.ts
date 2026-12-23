import test from "node:test";
import assert from "node:assert/strict";
import { reconcileDrafts } from "./shared-drafts";
import { createDraftWorkspace, sharedDraftKey } from "./journal-drafts";
import { PGlite } from "@electric-sql/pglite";
import { createPostgresJournalRepository } from "./server/journal-repository";

const key = "intake:new:today";
const entry = (n: number) => ({ updatedAt: n, value: { quantity: String(n) } });

test("three-way sync preserves unrelated drafts, pending edits, and offline deletions", () => {
  const local = {
    [key]: entry(2),
    "med:new": entry(1),
    "view:history": entry(1),
  };
  const remote = {
    [key]: entry(3),
    preferences: entry(1),
    "goal:new": entry(4),
  };
  const result = reconcileDrafts(
    local,
    { [key]: "1", "goal:new": "4" },
    remote,
  );
  assert.deepEqual(result.upload, { "med:new": entry(1), "goal:new": null });
  assert.deepEqual(result.download, { preferences: entry(1) });
  assert.deepEqual(result.conflicts, [key]);
  assert.deepEqual(
    reconcileDrafts({ [key]: entry(1) }, { [key]: "1" }, {}).download,
    { [key]: null },
  );
  assert.equal(
    sharedDraftKey("intake:new:today:9f11220c-4c64-484d-ba7f-2ad4cc991257"),
    true,
  );
});

test("clearing during the first upload survives reload", () => {
  let raw: string | null = null;
  const storage = {
    getItem: () => raw,
    setItem: (_: string, next: string) => {
      raw = next;
    },
  };
  const first = createDraftWorkspace("test");
  first.hydrate(storage);
  first.setDraft(key, { quantity: "1" });
  const sent = first.getSnapshot().drafts[key];
  first.clearDraft(key);
  const reopened = createDraftWorkspace("test");
  reopened.hydrate(storage);
  const { drafts, draftBases } = reopened.getSnapshot();
  assert.deepEqual(
    reconcileDrafts(drafts, draftBases, { [key]: sent }).upload,
    { [key]: null },
  );
});

test("draft repository rejects stale writes and keeps drafts separate from saved journal data", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const repo = createPostgresJournalRepository(
    async (sql, args) =>
      (await db.query<Record<string, unknown>>(sql, args)).rows,
  );
  const appRevision = await repo.stateVersion!("personal");
  const results = await Promise.all(
    [1, 2].map((n) => repo.writeDrafts("personal", 0, { [key]: entry(n) })),
  );
  assert.equal(results.filter(Boolean).length, 1);
  assert.deepEqual(await repo.readDrafts("other"), { version: 0, drafts: {} });
  assert.equal(await repo.readDrafts("personal", 1), null);
  assert.equal(await repo.writeDrafts("personal", 0, {}), false);
  assert.equal(await repo.writeDrafts("personal", 1, {}), true);
  assert.deepEqual(await repo.readDrafts("personal"), {
    version: 2,
    drafts: {},
  });
  assert.equal(await repo.stateVersion!("personal"), appRevision);
});
