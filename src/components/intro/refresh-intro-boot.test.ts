import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { INTRO_MOUNT_GRACE_MS, REFRESH_INTRO_BOOT } from "./refresh-intro-boot";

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
    performance: { now: () => 120, getEntriesByType: () => [{ type }] },
    matchMedia: () => ({ matches: reduced }),
    window,
    Event,
    setTimeout: (callback: () => void, delay: number) => {
      assert.equal(delay, INTRO_MOUNT_GRACE_MS);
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
