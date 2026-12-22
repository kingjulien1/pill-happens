import assert from "node:assert/strict";
import test from "node:test";
import { emptyData } from "./domain";
import {
  encodeJournalSnapshot,
  decodeJournalSnapshot,
} from "./journal-snapshot";
test("snapshot collections decode independently once and round trip escaped content", () => {
  const data = { ...emptyData(), appearanceUpdates: ["tab\tand\nnewline"] };
  const snapshot = decodeJournalSnapshot(encodeJournalSnapshot(data));
  assert.ok(Object.getOwnPropertyDescriptor(snapshot, "intakes")?.get);
  assert.deepEqual(snapshot.appearanceUpdates, data.appearanceUpdates);
  assert.equal(
    Object.getOwnPropertyDescriptor(snapshot, "appearanceUpdates")?.get,
    undefined,
  );
  assert.ok(Object.getOwnPropertyDescriptor(snapshot, "intakes")?.get);
  assert.equal(snapshot.intakes, snapshot.intakes);
  assert.deepEqual(snapshot, data);
  assert.throws(() => decodeJournalSnapshot("goals\t[]"));
});

test("refresh transfers changed collections, drops deleted keys and keeps unchanged indexes", async () => {
  const { collectionBatch } = await import("./server/workspace-collections");
  const source = { ...emptyData(), appearanceUpdates: ["old"] };
  const full = collectionBatch(encodeJournalSnapshot(source), null);
  const old = decodeJournalSnapshot(full.body);
  const medications = old.medications;
  const changed = collectionBatch(
    encodeJournalSnapshot({ ...emptyData(), settings: { timezone: "UTC" } }),
    JSON.stringify(full.versions),
  );
  assert.deepEqual(changed.body.split("\t").slice(0, 1), ["settings"]);
  const retained = Object.keys(changed.versions).filter(
    (key) => changed.versions[key] === full.versions[key],
  );
  const next = decodeJournalSnapshot(changed.body, { data: old, retained });
  assert.equal(next.medications, medications);
  assert.equal(next.settings.timezone, "UTC");
  assert.equal(next.appearanceUpdates, undefined);
  assert.ok(Object.getOwnPropertyDescriptor(next, "intakes")?.get);
  assert.equal(next.intakes, next.intakes);
  assert.equal(
    collectionBatch(
      encodeJournalSnapshot(source),
      JSON.stringify(full.versions),
    ).body,
    "",
  );
});
