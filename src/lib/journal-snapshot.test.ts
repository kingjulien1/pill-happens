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
