import assert from "node:assert/strict";
import test from "node:test";
import {
  bindRecent,
  recentSnapshot,
  recentWindow,
  recordRecent,
  refreshRecent,
} from "./recent-notifications";

test("the archive keeps every issuance for 30 minutes independently of toast slots or replacement IDs", (t) => {
  assert.equal(recentWindow, 30 * 60_000);
  const now = new Date("2026-12-18T12:00:00Z");
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now });
  bindRecent(null);
  try {
    for (let i = 0; i < 6; i++) {
      const createdAt = +now - i;
      recordRecent({
        key: JSON.stringify(["shared-id", createdAt]),
        createdAt,
        heading: "Saved",
        message: String(i),
      });
    }
    assert.deepEqual(
      recentSnapshot().map((item) => item.message),
      ["0", "1", "2", "3", "4", "5"],
    );
    recordRecent(recentSnapshot()[0]);
    assert.equal(recentSnapshot().length, 6);
    t.mock.timers.tick(recentWindow - 2);
    refreshRecent();
    assert.deepEqual(
      recentSnapshot().map((item) => item.message),
      ["0", "1"],
    );
    t.mock.timers.tick(2);
    assert.deepEqual(recentSnapshot(), []);
  } finally {
    bindRecent(null);
  }
});
