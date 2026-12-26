import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { INTRO_DURATION_MS, INTRO_ENTRY_MS, INTRO_WEAVE_MS, REFRESH_INTRO_BOOT, introPlayback } from "./refresh-intro-boot";

function incoming(type: string, handoff = false, reduced = false) {
  const attributes = new Map<string, string>();
  if (handoff) attributes.set("data-page-refresh-active", "restoring");
  const window = new EventTarget();
  let deadline: (() => void) | undefined;
  runInNewContext(REFRESH_INTRO_BOOT, {
    document: {
      documentElement: {
        setAttribute: attributes.set.bind(attributes),
        getAttribute: attributes.get.bind(attributes),
        removeAttribute: attributes.delete.bind(attributes),
      },
    },
    performance: { getEntriesByType: () => [{ type }] },
    matchMedia: () => ({ matches: reduced }),
    window,
    Event,
    setTimeout: (callback: () => void) => {
      deadline = callback;
      return 1;
    },
    clearTimeout: () => {
      deadline = undefined;
    },
  });
  return {
    active: () => attributes.has("data-refresh-intro"),
    window,
    timeout: () => deadline?.(),
  };
}
test("only reloads and intentional refresh handoffs play the intro", () => {
  assert.equal(incoming("navigate").active(), false);
  assert.equal(incoming("back_forward").active(), false);
  assert.equal(incoming("reload").active(), true);
  assert.equal(incoming("navigate", true).active(), true);
  assert.equal(incoming("reload", true, true).active(), false);
});
test("an unhydrated introduction times out and a cached document cannot replay it", () => {
  const slow = incoming("reload");
  slow.timeout();
  assert.equal(slow.active(), false);
  const mounted = incoming("reload");
  mounted.window.dispatchEvent(new Event("pill:intro-mounted"));
  mounted.timeout();
  assert.equal(mounted.active(), true);
  mounted.window.dispatchEvent(new Event("pagehide"));
  assert.equal(mounted.active(), false);
});

test("the weave flows straight into the flythrough and hands off on time", () => {
  const departure = INTRO_ENTRY_MS + INTRO_WEAVE_MS;
  assert.equal(introPlayback(departure).exit, 0);
  assert.ok(introPlayback(departure + 1).exit > 0);
  assert.deepEqual(introPlayback(INTRO_DURATION_MS), { entry: 1, weave: 1, exit: 1 });
});
