import assert from "node:assert/strict";
import { Script, createContext } from "node:vm";
import test from "node:test";
import {
  BRAND_REFRESH_MARKER,
  BRAND_REFRESH_MARKER_TTL,
} from "./brand-refresh";
import {
  PAGE_REFRESH_BOOT_SCRIPT,
  beginPageRefresh,
  finishPageRefresh,
  getPageRefreshPhase,
  getServerPageRefreshPhase,
  restorePageRefreshScroll,
  subscribePageRefresh,
} from "./page-refresh-handoff";
import { getPageEntryReadiness } from "./page-entry-readiness";

const ATTRIBUTE = "data-page-refresh-active";
const HISTORY_KEY = "__pillPageRefresh";
const CHANGE_EVENT = "pill:page-refresh-change";
const bootProgram = new Script(PAGE_REFRESH_BOOT_SCRIPT);

type BootBridge = {
  version: number;
  begin: () => boolean;
  finish: () => void;
  restoreScroll: () => void;
};

/** A document/parser harness, not a React mount: no paint/effect has run yet. */
function browser({
  now = 1_000_000,
  pathname = "/history",
  search = "?view=all",
  hash = "#logged-intakes",
  session,
  state = { __NA: true, tree: ["", { children: ["history"] }] } as unknown,
  storageDenied = false,
  historyDenied = false,
  viewport,
  objectScrollThrows = false,
  scrollThrows = false,
}: {
  now?: number;
  pathname?: string;
  search?: string;
  hash?: string;
  session?: string;
  state?: unknown;
  storageDenied?: boolean;
  historyDenied?: boolean;
  viewport?: { x: unknown; y: unknown };
  objectScrollThrows?: boolean;
  scrollThrows?: boolean;
} = {}) {
  let clockNow = now;
  let currentState = state;
  let timerSequence = 0;
  const timers = new Map<number, { at: number; callback: () => void }>();
  const attributes = new Map<string, string>();
  const styles = new Map<string, string>();
  const storage = new Map<string, string>();
  if (session !== undefined) storage.set(BRAND_REFRESH_MARKER, session);
  storage.set("unrelated-draft", "keep this value");
  const historyWrites: Array<{ title: string; url?: string }> = [];
  const listeners = new Map<string, Set<(event: Event) => void>>();
  const phaseEvents: string[] = [];
  const scrollCalls: unknown[][] = [];
  const document = {
    querySelector: () => ({
      getAttribute: (name: string) =>
        name === "data-page-entry-ready" ? "true" : null,
    }),
    documentElement: {
      getAttribute: (name: string) => attributes.get(name) ?? null,
      setAttribute: (name: string, value: string) =>
        attributes.set(name, value),
      removeAttribute: (name: string) => attributes.delete(name),
      style: {
        setProperty: (name: string, value: string) => styles.set(name, value),
        removeProperty: (name: string) => styles.delete(name),
      },
    },
  };
  const window = {
    location: { pathname, search, hash },
    history: {
      get state() {
        if (historyDenied) throw new Error("History unavailable");
        return currentState;
      },
      replaceState(value: unknown, title: string, url?: string) {
        if (historyDenied) throw new Error("History unavailable");
        currentState = value;
        historyWrites.push({ title, url });
      },
    },
    sessionStorage: {
      getItem(name: string) {
        if (storageDenied) throw new Error("Storage blocked");
        return storage.get(name) ?? null;
      },
      setItem(name: string, value: string) {
        if (storageDenied) throw new Error("Storage blocked");
        storage.set(name, value);
      },
      removeItem(name: string) {
        if (storageDenied) throw new Error("Storage blocked");
        storage.delete(name);
      },
    },
    Event,
    addEventListener(name: string, listener: (event: Event) => void) {
      const group = listeners.get(name) ?? new Set();
      group.add(listener);
      listeners.set(name, group);
    },
    removeEventListener(name: string, listener: (event: Event) => void) {
      listeners.get(name)?.delete(listener);
    },
    dispatchEvent(event: Event) {
      if (event.type === CHANGE_EVENT)
        phaseEvents.push(attributes.get(ATTRIBUTE) ?? "idle");
      for (const listener of listeners.get(event.type) ?? []) listener(event);
      return true;
    },
    setTimeout(callback: () => void, milliseconds: number) {
      const id = ++timerSequence;
      timers.set(id, { callback, at: clockNow + milliseconds });
      return id;
    },
    clearTimeout(id: number) {
      timers.delete(id);
    },
    scrollTo(...args: unknown[]) {
      scrollCalls.push(args);
      if (scrollThrows || (objectScrollThrows && typeof args[0] === "object"))
        throw new Error("Unsupported scroll call");
    },
  };
  if (viewport !== undefined)
    Object.assign(window, { scrollX: viewport.x, scrollY: viewport.y });
  const context = createContext({
    window,
    document,
    Date: class extends Date {
      static now() {
        return clockNow;
      }
    },
  });

  const run = () => bootProgram.runInContext(context);
  const advance = (milliseconds: number) => {
    const end = clockNow + milliseconds;
    for (;;) {
      const due = [...timers.entries()]
        .filter(([, timer]) => timer.at <= end)
        .sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!due) break;
      timers.delete(due[0]);
      clockNow = due[1].at;
      due[1].callback();
    }
    clockNow = end;
  };
  run();
  return {
    run,
    advance,
    window,
    document,
    attributes,
    styles,
    storage,
    historyWrites,
    phaseEvents,
    scrollCalls,
    timers,
    get state() {
      return currentState;
    },
    get bridge() {
      return (window as unknown as Record<string, unknown>)[
        HISTORY_KEY
      ] as BootBridge;
    },
    get phase() {
      return attributes.get(ATTRIBUTE) ?? "idle";
    },
  };
}

const marker = (at: number, path = "/history?view=all") =>
  JSON.stringify({ at, path });
const plain = (value: unknown) => JSON.parse(JSON.stringify(value));

test("a valid handoff marks the incoming document before body paint", () => {
  const page = browser({ session: marker(998_100) });
  assert.equal(page.phase, "restoring");
  assert.deepEqual(page.phaseEvents, ["restoring"]);
  assert.equal(
    page.timers.size,
    1,
    "only the independent deadline is scheduled",
  );
});

test("the newest valid source wins while mismatched or malformed sources are ignored", () => {
  for (const session of [
    marker(999_000),
    marker(999_900, "/medications"),
    "{",
  ]) {
    const page = browser({
      session,
      state: {
        __NA: true,
        [HISTORY_KEY]: { at: 999_500, path: "/history?view=all" },
      },
    });
    assert.equal(page.phase, "restoring");
    assert.equal(
      JSON.parse(page.storage.get(BRAND_REFRESH_MARKER)!).at,
      999_500,
    );
  }
  const page = browser({
    session: marker(999_900),
    state: { [HISTORY_KEY]: { at: 999_000, path: "/history?view=all" } },
  });
  assert.equal(JSON.parse(page.storage.get(BRAND_REFRESH_MARKER)!).at, 999_900);
});

test("expired, future, unrelated and malformed markers never activate a refresh", () => {
  const now = 1_000_000;
  const values = [
    marker(now - BRAND_REFRESH_MARKER_TTL),
    marker(now - BRAND_REFRESH_MARKER_TTL - 1),
    marker(now + 1),
    marker(now, "/history"),
    marker(now, "/history?view=active"),
    marker(now, "/"),
    "null",
    "[]",
    "not JSON",
    JSON.stringify({ at: String(now), path: "/history?view=all" }),
    JSON.stringify({ at: now }),
    '{"at":1e999,"path":"/history?view=all"}',
  ];
  for (const value of values) {
    const page = browser({ session: value });
    assert.equal(page.phase, "idle", value);
    assert.equal(page.storage.has(BRAND_REFRESH_MARKER), false);
    assert.equal(page.styles.size, 0);
    assert.equal(page.timers.size, 0);
  }
  assert.equal(
    browser({ session: marker(now - BRAND_REFRESH_MARKER_TTL + 1) }).phase,
    "restoring",
  );
});

test("login documents discard even an exact recent marker and cannot begin a refresh", () => {
  for (const pathname of ["/login", "/login/help"]) {
    const page = browser({
      pathname,
      search: "?next=history",
      session: marker(999_500, `${pathname}?next=history`),
    });
    assert.equal(page.phase, "idle");
    assert.equal(page.bridge.begin(), false);
    assert.equal(page.storage.has(BRAND_REFRESH_MARKER), false);
  }
});

test("blocked session storage restores from history without erasing Next state or the URL", () => {
  const nextState = {
    __NA: true,
    tree: ["", { children: ["history"] }],
    key: "keep",
  };
  const page = browser({
    storageDenied: true,
    state: {
      ...nextState,
      [HISTORY_KEY]: { at: 999_600, path: "/history?view=all" },
    },
  });
  assert.equal(page.phase, "restoring");
  page.bridge.finish();
  assert.deepEqual(plain(page.state), nextState);
  assert.equal(page.window.location.hash, "#logged-intakes");
  assert.ok(page.historyWrites.every(({ url }) => url === undefined));
});

test("begin writes the refresh marker to both stores and rejects duplicate reloads", () => {
  const page = browser();
  assert.equal(page.phase, "idle");
  assert.equal(page.bridge.begin(), true);
  assert.equal(page.phase, "reloading");
  assert.deepEqual(JSON.parse(page.storage.get(BRAND_REFRESH_MARKER)!), {
    at: 1_000_000,
    path: "/history?view=all",
  });
  const state = plain(page.state);
  assert.equal(state.__NA, true);
  assert.deepEqual(state.tree, ["", { children: ["history"] }]);
  assert.deepEqual(state[HISTORY_KEY], {
    at: 1_000_000,
    path: "/history?view=all",
  });
  const writes = page.historyWrites.length;
  page.advance(100);
  assert.equal(page.bridge.begin(), false);
  assert.equal(page.historyWrites.length, writes);
  assert.deepEqual(page.phaseEvents, ["reloading"]);
});

test("a new document adopts the refresh marker from history", () => {
  const outgoing = browser({ storageDenied: true });
  assert.equal(outgoing.bridge.begin(), true);
  const incoming = browser({
    now: 1_001_700,
    storageDenied: true,
    state: outgoing.state,
  });
  assert.equal(incoming.phase, "restoring");
  assert.equal(incoming.window.location.hash, "#logged-intakes");
});

test("an intentional refresh captures its viewport and restores it once after the document handoff", () => {
  const outgoing = browser({
    storageDenied: true,
    pathname: "/history/2026-11-04",
    search: "?view=all",
    viewport: { x: 24.5, y: 600 },
  });
  assert.equal(outgoing.bridge.begin(), true);
  outgoing.bridge.restoreScroll();
  assert.equal(
    outgoing.scrollCalls.length,
    0,
    "outgoing content must never be repositioned",
  );
  const incoming = browser({
    now: 1_000_800,
    storageDenied: true,
    pathname: "/history/2026-11-04",
    search: "?view=all",
    state: outgoing.state,
  });
  assert.equal(incoming.phase, "restoring");
  assert.equal(
    incoming.scrollCalls.length,
    0,
    "head boot waits for the ready-content signal",
  );
  incoming.bridge.restoreScroll();
  assert.deepEqual(plain(incoming.scrollCalls), [
    [{ left: 24.5, top: 600, behavior: "instant" }],
  ]);
  incoming.bridge.restoreScroll();
  assert.equal(incoming.scrollCalls.length, 1);
  assert.deepEqual(incoming.window.location, {
    pathname: "/history/2026-11-04",
    search: "?view=all",
    hash: "#logged-intakes",
  });
  assert.ok(incoming.historyWrites.every(({ url }) => url === undefined));
});

test("zero and finite boundary viewports remain valid; overscroll capture stays bounded", () => {
  for (const [input, expected] of [
    [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ],
    [
      { x: 10_000_000, y: 19.25 },
      { x: 10_000_000, y: 19.25 },
    ],
    [
      { x: -18, y: -0.5 },
      { x: 0, y: 0 },
    ],
    [
      { x: 10_000_100, y: 20_000_000 },
      { x: 10_000_000, y: 10_000_000 },
    ],
  ]) {
    const outgoing = browser({ viewport: input });
    outgoing.bridge.begin();
    const saved = JSON.parse(outgoing.storage.get(BRAND_REFRESH_MARKER)!);
    assert.deepEqual(saved.viewport, expected);
    const incoming = browser({
      now: 1_000_500,
      session: JSON.stringify(saved),
    });
    incoming.bridge.restoreScroll();
    assert.deepEqual(plain(incoming.scrollCalls), [
      [{ left: expected.x, top: expected.y, behavior: "instant" }],
    ]);
  }
});

test("invalid captured coordinates are omitted without preventing refresh", () => {
  for (const point of [
    { x: Number.NaN, y: 100 },
    { x: 0, y: Number.POSITIVE_INFINITY },
    { x: "12", y: 100 },
    { x: undefined, y: 100 },
  ]) {
    const page = browser({ viewport: point });
    assert.equal(page.bridge.begin(), true);
    const saved = JSON.parse(page.storage.get(BRAND_REFRESH_MARKER)!);
    assert.equal(Object.hasOwn(saved, "viewport"), false);
    assert.equal(page.phase, "reloading");
  }
});

test("malformed stored viewports do not spoil a valid refresh or trigger a scroll override", () => {
  for (const point of [
    null,
    [],
    {},
    { x: 0 },
    { x: "0", y: 600 },
    { x: 0, y: Number.NaN },
    { x: Number.NEGATIVE_INFINITY, y: 600 },
    { x: -0.01, y: 600 },
    { x: 0, y: 10_000_000.01 },
  ]) {
    const page = browser({
      state: {
        __NA: true,
        [HISTORY_KEY]: {
          at: 999_500,
          path: "/history?view=all",
          viewport: point,
        },
      },
    });
    assert.equal(page.phase, "restoring");
    page.bridge.restoreScroll();
    assert.equal(page.scrollCalls.length, 0);
    assert.equal(
      Object.hasOwn(
        JSON.parse(page.storage.get(BRAND_REFRESH_MARKER)!),
        "viewport",
      ),
      false,
    );
  }
});

test("cold links and legacy handoff markers keep their existing scroll policy", () => {
  const cold = browser();
  cold.bridge.restoreScroll();
  assert.equal(cold.phase, "idle");
  assert.equal(cold.scrollCalls.length, 0);
  const legacy = browser({ session: marker(999_500) });
  legacy.bridge.restoreScroll();
  assert.equal(legacy.phase, "restoring");
  assert.equal(legacy.scrollCalls.length, 0);
  assert.equal(legacy.window.location.hash, "#logged-intakes");
});

test("scroll restoration uses a numeric fallback if options are unsupported and never retries twice", () => {
  const saved = JSON.stringify({
    at: 999_500,
    path: "/history?view=all",
    viewport: { x: 20, y: 600 },
  });
  const page = browser({ session: saved, objectScrollThrows: true });
  assert.doesNotThrow(() => page.bridge.restoreScroll());
  assert.deepEqual(plain(page.scrollCalls), [
    [{ left: 20, top: 600, behavior: "instant" }],
    [20, 600],
  ]);
  page.bridge.restoreScroll();
  assert.equal(page.scrollCalls.length, 2);
  const unavailable = browser({ session: saved, scrollThrows: true });
  assert.doesNotThrow(() => unavailable.bridge.restoreScroll());
  unavailable.bridge.restoreScroll();
  assert.equal(unavailable.scrollCalls.length, 2);
});

test("finish and deadline discard an unused viewport as well as its marker", () => {
  const saved = JSON.stringify({
    at: 999_500,
    path: "/history?view=all",
    viewport: { x: 0, y: 600 },
  });
  for (const release of ["finish", "deadline"] as const) {
    const page = browser({ session: saved });
    if (release === "deadline") page.advance(23_000);
    else page.bridge[release]();
    page.bridge.restoreScroll();
    assert.equal(page.scrollCalls.length, 0);
    assert.equal(page.storage.has(BRAND_REFRESH_MARKER), false);
    assert.equal(Object.hasOwn(page.state as object, HISTORY_KEY), false);
    const next = browser({ state: page.state });
    next.bridge.restoreScroll();
    assert.equal(next.phase, "idle");
    assert.equal(next.scrollCalls.length, 0);
  }
});

test("the normal loading state ends immediately when the journal is ready", () => {
  for (const elapsed of [0, 100, 1_500, 7_000]) {
    const page = browser({ session: marker(1_000_000 - elapsed) });
    page.bridge.finish();
    page.bridge.finish();
    assert.equal(page.phase, "idle");
    assert.deepEqual(page.phaseEvents, ["restoring", "idle"]);
    assert.equal(page.timers.size, 0);
    assert.equal(page.storage.get("unrelated-draft"), "keep this value");
  }
});

test("a React-independent 23-second deadline releases even an unhydrated incoming document", () => {
  const page = browser({ session: marker(999_500) });
  page.advance(22_999);
  assert.equal(page.phase, "restoring");
  page.advance(1);
  assert.equal(page.phase, "idle");
  assert.equal(page.styles.size, 0);
  assert.equal(page.storage.has(BRAND_REFRESH_MARKER), false);
  assert.equal(Object.hasOwn(page.state as object, HISTORY_KEY), false);
  assert.deepEqual(page.phaseEvents, ["restoring", "idle"]);
});

test("returning from the back-forward cache releases a pending reload", () => {
  const page = browser();
  page.bridge.begin();
  page.window.dispatchEvent(new Event("pageshow"));
  assert.equal(page.phase, "reloading");
  const restored = new Event("pageshow");
  Object.defineProperty(restored, "persisted", { value: true });
  page.window.dispatchEvent(restored);
  assert.equal(page.phase, "idle");
  assert.equal(page.timers.size, 0);
  assert.equal(page.storage.has(BRAND_REFRESH_MARKER), false);
  assert.equal(page.bridge.begin(), true);
});

test("missing storage and history never throw or prevent an outgoing refresh", () => {
  const page = browser({ storageDenied: true, historyDenied: true });
  assert.equal(page.phase, "idle");
  assert.equal(page.bridge.begin(), true);
  assert.equal(page.phase, "reloading");
  assert.doesNotThrow(() => page.bridge.finish());
  assert.equal(page.phase, "idle");
});

test("running the boot script twice does not reset its phase, timers or event listeners", () => {
  const page = browser({ session: marker(999_500) });
  const firstBridge = page.bridge;
  const firstTimer = [...page.timers.keys()];
  page.run();
  assert.equal(page.bridge, firstBridge);
  assert.deepEqual([...page.timers.keys()], firstTimer);
  assert.deepEqual(page.phaseEvents, ["restoring"]);
});

test("client helpers are SSR-safe and subscribe to the same refresh bridge", () => {
  assert.equal(getPageRefreshPhase(), "idle");
  assert.equal(getServerPageRefreshPhase(), "idle");
  assert.equal(beginPageRefresh(), false);
  assert.doesNotThrow(finishPageRefresh);
  assert.doesNotThrow(restorePageRefreshScroll);
  assert.doesNotThrow(() => subscribePageRefresh(() => {})());

  const page = browser();
  const globals = ["window", "document"] as const;
  const previous = globals.map((key) =>
    Object.getOwnPropertyDescriptor(globalThis, key),
  );
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: page.window,
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: page.document,
  });
  try {
    let notifications = 0;
    const unsubscribe = subscribePageRefresh(() => notifications++);
    assert.equal(beginPageRefresh(), true);
    assert.equal(getPageRefreshPhase(), "reloading");
    assert.equal(getPageEntryReadiness(), false);
    finishPageRefresh();
    assert.equal(getPageRefreshPhase(), "idle");
    assert.equal(getPageEntryReadiness(), true);
    assert.equal(notifications, 2);
    unsubscribe();
    beginPageRefresh();
    finishPageRefresh();
    assert.equal(notifications, 2);
    assert.equal(getServerPageRefreshPhase(), "idle");
  } finally {
    globals.forEach((key, index) => {
      const descriptor = previous[index];
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
});
